import { GoogleGenAI, Type } from "@google/genai";
import { SymptomAnalysis } from "../types";

const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export async function analyzeSymptoms(symptoms: string, age: number, duration: string): Promise<SymptomAnalysis> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Analyze the following symptoms for a ${age}-year-old person who has felt this way for ${duration}.
    Symptoms: ${symptoms}
    
    Provide a structured analysis including common causes, home care advice, and when to see a doctor.
    Be professional, concise, and always include a strong medical disclaimer.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          common_causes: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of 3-4 potential common causes."
          },
          home_care: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of 3-4 home care tips."
          },
          see_doctor: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of warning signs that require a doctor visit."
          },
          disclaimer: {
            type: Type.STRING,
            description: "A standard medical disclaimer."
          }
        },
        required: ["common_causes", "home_care", "see_doctor", "disclaimer"]
      }
    }
  });

  try {
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    throw new Error("Failed to analyze symptoms. Please try again.");
  }
}

export async function analyzeMedicineImage(base64Image: string): Promise<{ medicine_name: string; dosage?: string; time?: string }> {
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Image
        }
      },
      {
        text: "Extract the medicine name, dosage, and recommended time from this medication label. Return as JSON."
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          medicine_name: { type: Type.STRING },
          dosage: { type: Type.STRING },
          time: { type: Type.STRING }
        },
        required: ["medicine_name"]
      }
    }
  });

  try {
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Failed to parse medicine scan:", error);
    throw new Error("Could not read medication label. Please try again or enter manually.");
  }
}
