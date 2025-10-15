import mongoose from "mongoose";

const chatSchema = new mongoose.Schema({
  userId: { 
    type: String, 
    required: true 
  },
  conversations: [
    {
      role: { 
        type: String, 
        enum: ["user", "assistant"], 
        required: true 
      },
      message: { 
        type: String, 
        required: true 
      },
      timestamp: { 
        type: Date, 
        default: Date.now 
      },
      suggestedDoctor: {
        name: String,
        speciality: String,
        experience: String,
        docId: String
      }
    }
  ],
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  lastUpdated: { 
    type: Date, 
    default: Date.now 
  }
});

const chatModel = mongoose.models.chat || mongoose.model("chat", chatSchema);

export default chatModel;