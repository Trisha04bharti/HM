import { GoogleGenerativeAI } from "@google/generative-ai";
import chatModel from "../model/chatModel.js";
import doctorModel from "../model/doctorModel.js";

// ======================= INITIALIZATION =======================

// ✅ Use the Gemini 2.5 Pro model (latest stable for high quality)
// For faster but slightly less deep responses, use "gemini-2.5-flash"
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ======================= DOCTOR DATA =======================
const AVAILABLE_DOCTORS = [
  { name: "Dr. Aarav Mehta", speciality: "General Physician", experience: "3 years", about: "Skilled General Physician known for accurate diagnosis and holistic treatment." },
  { name: "Dr. Sneha Kapoor", speciality: "Gynecologist", experience: "5 years", about: "Specializes in women's health and maternity care with compassionate support." },
  { name: "Dr. Neeraj Sharma", speciality: "Dermatologist", experience: "6 years", about: "Expert dermatologist offering skincare and cosmetic solutions." },
  { name: "Dr. Riya Verma", speciality: "Pediatrician", experience: "7 years", about: "Provides specialized child healthcare with warmth and care for all ages." },
  { name: "Dr. Manish Singh", speciality: "Neurologist", experience: "9 years", about: "Expert in treating neurological disorders and brain-related issues." },
  { name: "Dr. Aisha Khan", speciality: "Gastroenterologist", experience: "8 years", about: "Focused on digestive and liver health with a patient-centered approach." },
  { name: "Dr. Rahul Deshmukh", speciality: "General Physician", experience: "10 years", about: "Experienced in diagnosing and treating general ailments with efficiency." },
  { name: "Dr. Priya Malhotra", speciality: "Gynecologist", experience: "11 years", about: "Specializes in fertility, pregnancy, and women's wellness." },
  { name: "Dr. Arjun Bhatia", speciality: "Dermatologist", experience: "12 years", about: "Offers advanced dermatological treatments for skin and cosmetic concerns." },
  { name: "Dr. Kavita Joshi", speciality: "Pediatrician", experience: "9 years", about: "Provides expert pediatric care ensuring child wellness and growth." },
  { name: "Dr. Aditya Nair", speciality: "Neurologist", experience: "8 years", about: "Focuses on treating brain, nerve, and spinal disorders." },
  { name: "Dr. Tanvi Agarwal", speciality: "Gastroenterologist", experience: "10 years", about: "Treats stomach, liver, and digestive system issues with precision." },
  { name: "Dr. Ishaan Patel", speciality: "General Physician", experience: "11 years", about: "Provides comprehensive care for general illnesses and chronic conditions." },
  { name: "Dr. Meera Sinha", speciality: "Gynecologist", experience: "12 years", about: "Offers top gynecological care with focus on preventive women's health." }
];

const SYSTEM_PROMPT = `You are a helpful medical assistant for a doctor appointment booking platform. 

Available Doctors in our system:
${AVAILABLE_DOCTORS.map(doc => `- ${doc.name}: ${doc.speciality} (${doc.experience} experience)`).join('\n')}

Your role is to:
1. Provide general health information and guidance
2. Help users understand which type of specialist they might need
3. Explain common symptoms and when to seek medical care
4. Suggest ONLY doctors from the above list based on user symptoms
5. Guide users on appointment preparation

Important guidelines:
- Never provide specific diagnoses or prescribe medications
- Always remind users to consult healthcare professionals for medical advice
- Be empathetic, helpful, and keep responses concise
- When symptoms seem serious, urgently recommend seeing a doctor
- ONLY suggest doctors from the provided list above
- Match user symptoms to the most appropriate specialist
- If multiple doctors of same speciality exist, mention the most experienced one first

Speciality Guidelines:
- General Physician: Fever, cold, flu, general checkups, chronic conditions
- Gynecologist: Women's health, pregnancy, fertility, menstrual issues
- Dermatologist: Skin problems, acne, rashes, hair issues, cosmetic concerns
- Pediatrician: Child health, vaccination, growth issues (for patients under 18)
- Neurologist: Headaches, migraines, seizures, nerve problems, brain-related issues
- Gastroenterologist: Stomach pain, digestion issues, liver problems, acidity`;

// ======================= MAIN FUNCTIONS =======================

// ✅ Send message to chat
const sendMessage = async (req, res) => {
  try {
    const { userId, message } = req.body;

    if (!message || message.trim() === "") {
      return res.json({ success: false, message: "Message cannot be empty" });
    }

    // Get or create chat history
    let chatHistory = await chatModel.findOne({ userId });
    if (!chatHistory) {
      chatHistory = new chatModel({ userId, conversations: [] });
    }

    // Add user message
    chatHistory.conversations.push({ role: "user", message });

    // Prepare conversation context (last 10 messages)
    const conversationContext = chatHistory.conversations
      .slice(-10)
      .map(conv => `${conv.role}: ${conv.message}`)
      .join("\n");

    // ✅ Use latest model from your API list (gemini-2.5-pro)
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `${SYSTEM_PROMPT}\n\nConversation history:\n${conversationContext}\n\nUser: ${message}\n\nProvide a helpful medical response and suggest the most appropriate doctor from our list (if applicable).\nAssistant:`;

    // Generate Gemini response
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const botReply = response.text();

    // Identify suitable doctor
    const suggestedDoctor = await findBestDoctor(message, botReply);

    // Add assistant message
    const assistantMessage = { role: "assistant", message: botReply };
    if (suggestedDoctor) assistantMessage.suggestedDoctor = suggestedDoctor;

    chatHistory.conversations.push(assistantMessage);
    chatHistory.lastUpdated = Date.now();
    await chatHistory.save();

    res.json({
      success: true,
      message: botReply,
      suggestedDoctor,
    });

  } catch (error) {
    console.error("Chat error:", error);
    res.json({
      success: false,
      message: "I'm having trouble processing your request. Please try again later.",
      error: error.message
    });
  }
};

// ✅ Get chat history
const getChatHistory = async (req, res) => {
  try {
    const { userId } = req.body;
    const chatHistory = await chatModel.findOne({ userId });

    if (!chatHistory) {
      return res.json({ success: true, conversations: [] });
    }

    res.json({ success: true, conversations: chatHistory.conversations });
  } catch (error) {
    console.error("Error fetching chat history:", error);
    res.json({ success: false, message: error.message });
  }
};

// ✅ Clear chat history
const clearChatHistory = async (req, res) => {
  try {
    const { userId } = req.body;
    await chatModel.findOneAndDelete({ userId });

    res.json({ success: true, message: "Chat history cleared successfully" });
  } catch (error) {
    console.error("Error clearing chat history:", error);
    res.json({ success: false, message: error.message });
  }
};

// ======================= HELPER FUNCTION =======================
const findBestDoctor = async (message, aiResponse) => {
  const text = (message + " " + aiResponse).toLowerCase();

  const specialityKeywords = {
    "General Physician": ["fever", "cold", "flu", "cough", "general", "checkup", "fatigue", "weakness", "viral"],
    "Gynecologist": ["pregnancy", "pregnant", "menstrual", "period", "women", "fertility", "pcos", "gynec", "ovary"],
    "Dermatologist": ["skin", "rash", "acne", "hair", "dermat", "eczema", "psoriasis", "allergy", "pimple"],
    "Pediatrician": ["child", "kid", "baby", "infant", "pediatr", "vaccination", "growth", "toddler"],
    "Neurologist": ["headache", "migraine", "seizure", "nerve", "brain", "neuro", "dizzy", "paralysis", "memory"],
    "Gastroenterologist": ["stomach", "digest", "gastro", "liver", "constipation", "diarrhea", "acidity", "abdomen", "bowel"]
  };

  let bestMatch = null;
  let maxScore = 0;

  for (const [speciality, keywords] of Object.entries(specialityKeywords)) {
    let score = 0;
    keywords.forEach(keyword => {
      if (text.includes(keyword)) score++;
    });

    if (score > maxScore) {
      maxScore = score;
      bestMatch = speciality;
    }
  }

  if (bestMatch) {
    const matchingDoctors = AVAILABLE_DOCTORS.filter(doc => doc.speciality === bestMatch)
      .sort((a, b) => parseInt(b.experience) - parseInt(a.experience));

    if (matchingDoctors.length > 0) {
      const selectedDoctor = matchingDoctors[0];

      try {
        const dbDoctor = await doctorModel.findOne({
          name: selectedDoctor.name,
          available: true
        }).select("_id name speciality fee experience");

        return {
          name: selectedDoctor.name,
          speciality: selectedDoctor.speciality,
          experience: selectedDoctor.experience,
          about: selectedDoctor.about,
          docId: dbDoctor ? dbDoctor._id.toString() : null,
          fee: dbDoctor ? dbDoctor.fee : null
        };
      } catch (dbError) {
        console.log("Database lookup failed, returning doctor without ID");
        return {
          name: selectedDoctor.name,
          speciality: selectedDoctor.speciality,
          experience: selectedDoctor.experience,
          about: selectedDoctor.about,
          docId: null,
          fee: null
        };
      }
    }
  }

  return null;
};

export { sendMessage, getChatHistory, clearChatHistory };
