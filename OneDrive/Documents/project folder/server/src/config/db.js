const mongoose = require('mongoose');
const env = require('./env');

let isConnected = false;
let isInMemory = false;

// In-memory document storage engine for zero-dependency local execution
class InMemoryCollection {
  constructor(name) {
    this.name = name;
    this.docs = new Map();
  }

  _clone(doc) {
    if (!doc) return null;
    return JSON.parse(JSON.stringify(doc));
  }

  _matchesQuery(doc, query = {}) {
    for (const key in query) {
      if (key === '_id') {
        const queryId = query._id?.toString?.() || query._id;
        const docId = doc._id?.toString?.() || doc._id;
        if (queryId !== docId) return false;
      } else if (typeof query[key] === 'object' && query[key] !== null) {
        if (query[key].$in && Array.isArray(query[key].$in)) {
          if (!query[key].$in.includes(doc[key])) return false;
        } else if (query[key].$ne !== undefined) {
          if (doc[key] === query[key].$ne) return false;
        } else if (query[key].$regex) {
          const re = new RegExp(query[key].$regex, query[key].$options || '');
          if (!re.test(doc[key] || '')) return false;
        }
      } else if (doc[key] !== query[key]) {
        return false;
      }
    }
    return true;
  }

  async findOne(query = {}) {
    for (const doc of this.docs.values()) {
      if (this._matchesQuery(doc, query)) {
        return this._wrapDoc(this._clone(doc));
      }
    }
    return null;
  }

  async findById(id) {
    const doc = this.docs.get(id?.toString());
    return doc ? this._wrapDoc(this._clone(doc)) : null;
  }

  find(query = {}) {
    const matched = [];
    for (const doc of this.docs.values()) {
      if (this._matchesQuery(doc, query)) {
        matched.push(this._clone(doc));
      }
    }

    let sortField = null;
    let sortAsc = true;
    let limitVal = null;
    let skipVal = 0;

    const queryObj = {
      sort: (sortOptions) => {
        if (typeof sortOptions === 'object' && sortOptions !== null) {
          const field = Object.keys(sortOptions)[0];
          sortField = field;
          sortAsc = sortOptions[field] > 0;
        }
        return queryObj;
      },
      skip: (n) => {
        skipVal = n;
        return queryObj;
      },
      limit: (n) => {
        limitVal = n;
        return queryObj;
      },
      select: () => queryObj,
      lean: () => queryObj,
      exec: async () => {
        let results = [...matched];
        if (sortField) {
          results.sort((a, b) => {
            const valA = a[sortField] || 0;
            const valB = b[sortField] || 0;
            if (valA < valB) return sortAsc ? -1 : 1;
            if (valA > valB) return sortAsc ? 1 : -1;
            return 0;
          });
        }
        if (skipVal) {
          results = results.slice(skipVal);
        }
        if (limitVal !== null) {
          results = results.slice(0, limitVal);
        }
        return results.map(d => this._wrapDoc(d));
      },
      then: (resolve, reject) => {
        return queryObj.exec().then(resolve, reject);
      }
    };

    return queryObj;
  }

  async create(data) {
    const id = data._id ? data._id.toString() : (Date.now() + '-' + Math.random().toString(36).substring(2, 9));
    const now = new Date();
    const doc = {
      ...data,
      _id: id,
      id: id,
      createdAt: data.createdAt || now,
      updatedAt: data.updatedAt || now
    };
    this.docs.set(id, doc);
    return this._wrapDoc(this._clone(doc));
  }

  async findByIdAndUpdate(id, update, options = { new: true }) {
    const stringId = id?.toString();
    const existing = this.docs.get(stringId);
    if (!existing) return null;

    let updatedData = { ...existing };
    if (update.$set) {
      updatedData = { ...updatedData, ...update.$set };
    } else {
      updatedData = { ...updatedData, ...update };
    }
    updatedData.updatedAt = new Date();
    this.docs.set(stringId, updatedData);
    return this._wrapDoc(this._clone(updatedData));
  }

  async updateOne(query, update) {
    const doc = await this.findOne(query);
    if (!doc) return { modifiedCount: 0 };
    return this.findByIdAndUpdate(doc._id, update);
  }

  async findByIdAndDelete(id) {
    const stringId = id?.toString();
    const existing = this.docs.get(stringId);
    if (existing) {
      this.docs.delete(stringId);
      return this._wrapDoc(this._clone(existing));
    }
    return null;
  }

  async deleteMany(query = {}) {
    let deletedCount = 0;
    for (const [id, doc] of this.docs.entries()) {
      if (this._matchesQuery(doc, query)) {
        this.docs.delete(id);
        deletedCount++;
      }
    }
    return { deletedCount };
  }

  async countDocuments(query = {}) {
    let count = 0;
    for (const doc of this.docs.values()) {
      if (this._matchesQuery(doc, query)) {
        count++;
      }
    }
    return count;
  }

  _wrapDoc(raw) {
    if (!raw) return null;
    const collection = this;
    return {
      ...raw,
      save: async function() {
        const id = this._id?.toString() || this.id?.toString();
        this.updatedAt = new Date();
        collection.docs.set(id, { ...this });
        return this;
      },
      toObject: function() {
        const copy = { ...this };
        delete copy.save;
        delete copy.toObject;
        return copy;
      }
    };
  }
}

const inMemoryStores = new Map();

function getInMemoryModel(name) {
  if (!inMemoryStores.has(name)) {
    inMemoryStores.set(name, new InMemoryCollection(name));
  }
  return inMemoryStores.get(name);
}

async function connectDB() {
  if (env.MONGODB_URI) {
    try {
      console.log('🔄 Attempting connection to MongoDB URI...');
      await mongoose.connect(env.MONGODB_URI, {
        serverSelectionTimeoutMS: 3000
      });
      isConnected = true;
      isInMemory = false;
      console.log('✅ Connected to MongoDB successfully.');
      return;
    } catch (err) {
      console.warn(`⚠️ MongoDB connection failed: ${err.message}. Falling back to In-Memory DB.`);
    }
  }

  isConnected = true;
  isInMemory = true;
  console.log('⚡ Running with In-Memory Document Store (zero-external dependency mode).');
}

function getDatabaseStatus() {
  return {
    connected: isConnected,
    isInMemory,
    databaseType: isInMemory ? 'in-memory-store' : 'mongodb',
  };
}

module.exports = {
  connectDB,
  getInMemoryModel,
  getDatabaseStatus,
  isInMemoryMode: () => isInMemory
};
