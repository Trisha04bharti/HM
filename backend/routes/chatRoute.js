import express from "express";
import { sendMessage, getChatHistory, clearChatHistory } from "../controllers/chatController.js";
import authUser from "../middleware/authUser.js";

const chatRouter = express.Router();

// Protected routes - require user authentication
chatRouter.post("/send", authUser, sendMessage);
chatRouter.get("/history", authUser, getChatHistory);
chatRouter.post("/clear", authUser, clearChatHistory);

export default chatRouter;