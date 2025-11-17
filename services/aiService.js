const OpenAI = require("openai");

let openai;
try {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
} catch (err) {
  console.error("Failed to initialize OpenAI:", err);
  throw err;
}

/**
 * Identify aircraft part using GPT-4.1 Vision
 */
async function identifyAircraftPart(partName, partNumber, imageUrls = []) {
  try {
    console.log("AI Identifying part...");

    // Build input message for model
    const input = [
      {
        role: "system",
        content: `
          You are an expert in aircraft & automobile parts identification.
          Analyze the provided details and return a clean JSON response.
        `,
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: `
              Identify the part from the following information.

              Part Name: ${partName || "N/A"}
              Part Number: ${partNumber || "N/A"}

              Respond ONLY in JSON:
              {
                "identifiedPart": "",
                "identifiedPartNumber": "",
                "confidence": 0.0,
                "description": ""
              }
            `,
          },
          ...imageUrls.map((url) => ({
            type: "input_image",
            image_url: url,
          })),
        ],
      },
    ];

    // Use the chat completions API
    const response = await openai.chat.completions.create({
      model: "gpt-4-vision-preview",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: input[1].content[0].text },
            ...imageUrls.map(url => ({
              type: "image_url",
              image_url: { url }
            }))
          ]
        }
      ],
      max_tokens: 1000,
      temperature: 0.3
    });

    const aiText = response.choices[0]?.message?.content;
    
    if (!aiText) {
      throw new Error("No response content from AI");
    }

    // Try to extract JSON from the response
    try {
      // Extract JSON string from markdown code block if present
      const jsonMatch = aiText.match(/```(?:json)?\n([\s\S]*?)\n```/);
      const jsonString = jsonMatch ? jsonMatch[1] : aiText;
      const result = JSON.parse(jsonString);
      
      return {
        identifiedPart: result.identifiedPart || partName,
        identifiedPartNumber: result.identifiedPartNumber || partNumber || "",
        confidence: result.confidence || 0.9,
        description: result.description || ""
      };
    } catch (err) {
      console.error("AI JSON Parse Error:", err.message, "\nResponse:", aiText);
      return {
        identifiedPart: partName,
        identifiedPartNumber: partNumber || "",
        confidence: 0.7,
        description: "AI response format was unexpected",
        _raw: aiText,
        error: err.message
      };
    }
  } catch (err) {
    console.error("AI Error:", err.message);

    return {
      identifiedPart: partName || "Unknown",
      identifiedPartNumber: partNumber || "",
      confidence: 0.4,
      description: "AI identification failed",
      error: err.message,
    };
  }
}

module.exports = {
  identifyAircraftPart,
};
