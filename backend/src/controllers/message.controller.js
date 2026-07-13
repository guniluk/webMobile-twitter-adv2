import asyncHandler from 'express-async-handler';
import { getAuth } from '@clerk/express';

import User from '../models/user.model.js';
import ChatRoom from '../models/chatRoom.model.js';
import Message from '../models/message.model.js';

// 1. 대화방 목록 조회
export const getChatRooms = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const user = await User.findOne({ clerkId: userId });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const { q } = req.query;
  let roomFilter = { participants: user._id };

  if (q && q.trim()) {
    const query = q.trim();
    const regex = new RegExp(query, 'i');

    // 유저네임 또는 이름에 검색어가 포함된 유저들 찾기
    const matchedUsers = await User.find({
      $or: [
        { username: { $regex: regex } },
        { firstName: { $regex: regex } },
        { lastName: { $regex: regex } },
      ]
    }).select('_id');
    const matchedUserIds = matchedUsers.map(u => u._id);

    // 메시지 내용 중에 검색어가 포함된 메시지들의 대화방 ID 찾기
    const matchedMessages = await Message.find({
      text: { $regex: regex }
    }).select('chatRoom');
    const matchedRoomIds = matchedMessages.map(m => m.chatRoom);

    // 내 대화방 중 (상대방 유저가 매치되었거나 OR 메시지가 매치된 방)
    roomFilter = {
      $and: [
        { participants: user._id },
        {
          $or: [
            { participants: { $in: matchedUserIds } },
            { _id: { $in: matchedRoomIds } }
          ]
        }
      ]
    };
  }

  const rooms = await ChatRoom.find(roomFilter)
    .sort({ lastMessageAt: -1 })
    .populate('participants', 'username firstName lastName profilePicture');

  const formattedRooms = await Promise.all(
    rooms.map(async (room) => {
      const otherUser = room.participants.find(
        (p) => p._id.toString() !== user._id.toString()
      );
      
      const unreadCount = await Message.countDocuments({
        chatRoom: room._id,
        recipient: user._id,
        read: false,
      });

      return {
        _id: room._id,
        lastMessage: room.lastMessage,
        lastMessageSender: room.lastMessageSender,
        lastMessageAt: room.lastMessageAt,
        createdAt: room.createdAt,
        otherUser: otherUser || null,
        unread: unreadCount > 0,
      };
    })
  );

  res.status(200).json({ chatRooms: formattedRooms });
});

// 2. 특정 대화방의 메시지 조회
export const getMessages = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const user = await User.findOne({ clerkId: userId });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const { roomId } = req.params;
  const room = await ChatRoom.findById(roomId);
  if (!room) {
    return res.status(404).json({ message: 'Chat room not found' });
  }

  if (!room.participants.includes(user._id)) {
    return res.status(403).json({ message: 'Unauthorized' });
  }

  // 현재 유저가 수신한 이 방의 안 읽은 메시지들을 읽음 처리
  await Message.updateMany(
    { chatRoom: roomId, recipient: user._id, read: false },
    { $set: { read: true } }
  );

  const messages = await Message.find({ chatRoom: roomId })
    .sort({ createdAt: 1 })
    .populate('sender', 'username firstName lastName profilePicture');

  res.status(200).json({ messages });
});

// 3. 메시지 전송 (대화방 없으면 자동 생성)
export const sendMessage = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const user = await User.findOne({ clerkId: userId });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const { recipientId, text } = req.body;
  if (!recipientId || !text || !text.trim()) {
    return res.status(400).json({ message: 'Recipient ID and text are required' });
  }

  const recipient = await User.findById(recipientId);
  if (!recipient) {
    return res.status(404).json({ message: 'Recipient not found' });
  }

  let room = await ChatRoom.findOne({
    participants: { $all: [user._id, recipient._id] },
  });

  if (!room) {
    room = await ChatRoom.create({
      participants: [user._id, recipient._id],
      lastMessage: text.trim(),
      lastMessageSender: user._id,
      lastMessageAt: new Date(),
    });
  } else {
    room.lastMessage = text.trim();
    room.lastMessageSender = user._id;
    room.lastMessageAt = new Date();
    await room.save();
  }

  const message = await Message.create({
    chatRoom: room._id,
    sender: user._id,
    recipient: recipient._id,
    text: text.trim(),
  });

  const populatedMessage = await message.populate('sender', 'username firstName lastName profilePicture');

  // Socket.io 실시간 전송
  const io = req.app.get("io");
  if (io) {
    // 대화방 내부(방 참가자)로 메시지 전파
    io.to(room._id.toString()).emit("new_message", populatedMessage);

    // 대화방 외부의 수신자에게 실시간 메시지 알림 전송 (대화방 목록 갱신 및 앱 내 배너 알림용)
    io.emit(`new_message_notification_${recipient._id.toString()}`, {
      roomId: room._id,
      message: populatedMessage,
    });
  }

  res.status(201).json({ message: populatedMessage, roomId: room._id });
});

// 4. 대화방 삭제 API 추가 (참가자 기반 삭제 혹은 통째로 삭제)
export const deleteChatRoom = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const user = await User.findOne({ clerkId: userId });
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const { roomId } = req.params;
  const room = await ChatRoom.findById(roomId);
  if (!room) {
    return res.status(404).json({ message: 'Chat room not found' });
  }

  if (!room.participants.includes(user._id)) {
    return res.status(403).json({ message: 'Unauthorized' });
  }

  // 1:1 대화방이므로 대화방 자체와 연관 메시지 모두 삭제
  await ChatRoom.findByIdAndDelete(roomId);
  await Message.deleteMany({ chatRoom: roomId });

  res.status(200).json({ message: 'Chat room and its messages deleted successfully' });
});
