class PlannerAgent {
  constructor() {
    this.name = 'planner';
  }

  plan(workflowSnapshot) {
    const nodes = workflowSnapshot.nodes || [];
    const edges = workflowSnapshot.edges || [];

    if (nodes.length === 0) {
      return {
        success: false,
        error: 'Workflow contains no nodes.',
        steps: [],
        confidenceScore: 0.0
      };
    }

    // Build Adjacency List & In-Degrees for Topological Sorting (Kahn's Algorithm)
    const inDegree = new Map();
    const adj = new Map();
    const nodeMap = new Map();

    nodes.forEach(node => {
      inDegree.set(node.id, 0);
      adj.set(node.id, []);
      nodeMap.set(node.id, node);
    });

    edges.forEach(edge => {
      if (inDegree.has(edge.target) && adj.has(edge.source)) {
        inDegree.set(edge.target, inDegree.get(edge.target) + 1);
        adj.get(edge.source).push(edge.target);
      }
    });

    const queue = [];
    inDegree.forEach((degree, nodeId) => {
      if (degree === 0) {
        queue.push(nodeId);
      }
    });

    const orderedNodeIds = [];
    while (queue.length > 0) {
      const current = queue.shift();
      orderedNodeIds.push(current);

      const neighbors = adj.get(current) || [];
      for (const nextId of neighbors) {
        inDegree.set(nextId, inDegree.get(nextId) - 1);
        if (inDegree.get(nextId) === 0) {
          queue.push(nextId);
        }
      }
    }

    // Check for cycles or unattached nodes
    let confidenceScore = 1.0;
    if (orderedNodeIds.length < nodes.length) {
      // Fallback: append unvisited nodes
      nodes.forEach(node => {
        if (!orderedNodeIds.includes(node.id)) {
          orderedNodeIds.push(node.id);
        }
      });
      confidenceScore = 0.75; // cycle or orphan nodes detected
    }

    const steps = orderedNodeIds.map((id, index) => {
      const node = nodeMap.get(id);
      return {
        stepIndex: index + 1,
        nodeId: id,
        label: node.data?.label || node.id,
        type: node.type || 'action',
        provider: node.data?.provider || 'system',
        action: node.data?.action || 'run',
        config: node.data?.config || {},
        status: 'pending'
      };
    });

    return {
      success: true,
      steps,
      totalSteps: steps.length,
      confidenceScore,
      plannedAt: new Date().toISOString()
    };
  }
}

module.exports = new PlannerAgent();
