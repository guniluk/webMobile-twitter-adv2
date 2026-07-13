import express from 'express';
import { protectRoute } from '../middleware/auth.middleware.js';
import {
  getChatRooms,
  getMessages,
  sendMessage,
  deleteChatRoom,
} from '../controllers/message.controller.js';

const router = express.Router();

router.get('/rooms', protectRoute, getChatRooms);
router.get('/rooms/:roomId/messages', protectRoute, getMessages);
router.post('/send', protectRoute, sendMessage);
router.delete('/rooms/:roomId', protectRoute, deleteChatRoom);

export default router;
