const NotificationModel = require('../models/Notification');

class NotificationService {
  async listUserNotifications(userId, limit = 50) {
    const notifications = await NotificationModel.find({ owner: userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
    const unreadCount = await NotificationModel.countDocuments({ owner: userId, isRead: false });
    return { items: notifications, unreadCount };
  }

  async markAsRead(userId, notificationId) {
    return NotificationModel.findByIdAndUpdate(notificationId, { isRead: true });
  }

  async markAllAsRead(userId) {
    return NotificationModel.updateMany({ owner: userId, isRead: false }, { $set: { isRead: true } });
  }
}

module.exports = new NotificationService();
