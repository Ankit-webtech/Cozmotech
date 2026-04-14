require("dotenv").config();

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const users = []; /////simple in-memory storage

///// Groq API integration for /ask endpoint

const askGroq = async (question) => {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: String(question) }],
      max_tokens: 512,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    const err = new Error(data?.error?.message || "API se answer nahi aaya");
    err.isAiError = true;
    err.details = data;
    throw err;
  }

  return data?.choices?.[0]?.message?.content || "";
};









///////// authentication middleware to protect /ask endpoint

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message : "No token provided" });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};





/////// POST /auth/register endpoint for user registration

app.post("/auth/register", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Please enter Email and password" });
    }
    const normalizedEmail = String(email).trim().toLowerCase();

    const existingUser = users.find((user) => user.email === normalizedEmail);
    if (existingUser) {
      return res.status(400).json({ message : "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = {
      _id: (users.length + 1).toString(),
      email: normalizedEmail,
      password: hashedPassword,
    };

    users.push(user);

    return res.json({ message: "User registered successfully" });
  } catch (error) {
    return res.status(500).json({ error: "Internal server error" });
  }
});





/////////// POST /auth/login endpoint for user login and JWT token generation

app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = users.find((item) => item.email === normalizedEmail);

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Wrong passwords" });
    }

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({ token });
  } catch (error) {
    return res.status(500).json({ message: "Internal server - Login error" });
  }
});





///// POST /ask endpoint protected by verifyToken middleware, uses askGroq to get answer from Groq API

app.post("/ask", verifyToken, async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || !String(question).trim()) {
      return res.status(400).json({ error: "Question is required" });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ error: "GROQ_API_KEY missing hai .env mein" });
    }

    console.log(`[ASK] User: ${req.user.email} | Question: ${question.substring(0, 50)}`);

    const answer = await askGroq(question);

    console.log(`[ASK] Answer generated for ${req.user.email}`);

    return res.json({
      question,
      answer,
      askedBy: req.user.email,
    });

  } catch (error) {
    if (error.isAiError) {
      console.error("Groq API error:", error.details || error.message);
      return res.status(500).json({ error: error.message });
    }
    console.error("Ask endpoint error:", error);
    return res.status(500).json({ error: "Failed to process question" });
  }
});





//// Health check endpoint // server port  , get / to check if server is running 

app.get("/", (_req, res) => {
  res.json({ message: "JWT Authentication + AI Q&A API is running" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});






//////// ending be like - // Groq isliye use kiya kyuki anthropic ke credits low chal rahe the or openai ke credits bhi available nahi the, toh fallback ke liye ek aur option add kar diya hai. Groq ka API structure bhi similar hai toh easily integrate ho gaya.







/////////////////////////////////////////anthropic api and openai api integration code (commented out for now, can be used as fallback if needed)

// require("dotenv").config();

// const express = require("express");
// const bcrypt = require("bcryptjs");
// const jwt = require("jsonwebtoken");

// const app = express();
// const PORT = process.env.PORT || 3000;

// app.use(express.json()); 

// /////  In-memory users store (for internship task) 
// const users = [];

// const askAnthropic = async (question) => {
//   const response = await fetch("https://api.anthropic.com/v1/messages", {
//     method: "POST",
//     headers: {
//       "x-api-key": process.env.ANTHROPIC_API_KEY,
//       "anthropic-version": "2023-06-01",
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify({
//       model: "claude-sonnet-4-20250514",
//       max_tokens: 512,
//       messages: [{ role: "user", content: String(question) }],
//     }),
//   });

//   const data = await response.json();

//   if (!response.ok) {
//     const err = new Error(data?.error?.message || "Failed to get answer from Anthropic API");
//     err.isAiError = true;
//     err.details = data;
//     throw err;
//   }

//   return (
//     data?.content?.find((item) => item.type === "text")?.text ||
//     data?.content?.[0]?.text ||
//     ""
//   );
// };

// const askOpenAI = async (question) => {
//   const response = await fetch("https://api.openai.com/v1/chat/completions", {
//     method: "POST",
//     headers: {
//       Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
//       "content-type": "application/json",
//     },
//     body: JSON.stringify({
//       model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
//       messages: [{ role: "user", content: String(question) }],
//       max_tokens: 512,
//     }),
//   });

//   const data = await response.json();

//   if (!response.ok) {
//     const err = new Error(data?.error?.message || "Failed to get answer from OpenAI API");
//     err.isAiError = true;
//     err.details = data;
//     throw err;
//   }

//   return data?.choices?.[0]?.message?.content || "";
// };

// const verifyToken = (req, res, next) => {
//   const authHeader = req.headers.authorization;
//   const token = authHeader?.split(" ")[1];

//   if (!token) {
//     return res.status(401).json({ error: "No token" });
//   }

//   try {
//     req.user = jwt.verify(token, process.env.JWT_SECRET);
//     return next();
//   } catch (error) {
//     return res.status(401).json({ error: "Invalid or expired token" });
//   }
// };

// app.post("/auth/register", async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     if (!email || !password) {
//       return res.status(400).json({ error: "Email and password are required" });
//     }

//     const normalizedEmail = String(email).trim().toLowerCase();

//     const existingUser = users.find((user) => user.email === normalizedEmail);
//     if (existingUser) {
//       return res.status(400).json({ error: "User already exists" });
//     }

//     const hashedPassword = await bcrypt.hash(password, 10);

//     const user = {
//       _id: (users.length + 1).toString(),
//       email: normalizedEmail,
//       password: hashedPassword,
//     };

//     users.push(user);

//     return res.json({ message: "User registered successfully" });
//   } catch (error) {
//     return res.status(500).json({ error: "Internal server error" });
//   }
// });

// app.post("/auth/login", async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     if (!email || !password) {
//       return res.status(400).json({ error: "Email and password are required" });
//     }

//     const normalizedEmail = String(email).trim().toLowerCase();
//     const user = users.find((item) => item.email === normalizedEmail);

//     if (!user) {
//       return res.status(401).json({ error: "Invalid credentials" });
//     }

//     const isPasswordValid = await bcrypt.compare(password, user.password);
//     if (!isPasswordValid) {
//       return res.status(401).json({ error: "Invalid credentials" });
//     }

//     const token = jwt.sign(
//       { userId: user._id, email: user.email },
//       process.env.JWT_SECRET,
//       { expiresIn: "7d" }
//     );

//     return res.json({ token });
//   } catch (error) {
//     return res.status(500).json({ error: "Internal server error" });
//   }
// });

// app.post("/ask", verifyToken, async (req, res) => {
//   try {
//     const { question } = req.body;

//     if (!question || !String(question).trim()) {
//       return res.status(400).json({ error: "Question is required" });
//     }

//     const provider = (process.env.AI_PROVIDER || "anthropic").toLowerCase().trim();
//     let answer = "";

//     if (provider === "openai") {
//       if (!process.env.OPENAI_API_KEY) {
//         return res.status(500).json({ error: "OPENAI_API_KEY is missing in .env" });
//       }
//       answer = await askOpenAI(question);
//     } else {
//       if (!process.env.ANTHROPIC_API_KEY) {
//         return res.status(500).json({ error: "ANTHROPIC_API_KEY is missing in .env" });
//       }

//       try {
//         answer = await askAnthropic(question);
//       } catch (error) {
//         const isLowCredit = String(error.message).toLowerCase().includes("credit balance is too low");

//         if (isLowCredit && process.env.OPENAI_API_KEY) {
//           console.error("Anthropic low credit. Falling back to OpenAI.");
//           answer = await askOpenAI(question);
//         } else {
//           throw error;
//         }
//       }
//     }

//     return res.json({
//       question,
//       answer,
//       askedBy: req.user.email,
//     });
//   } catch (error) {
//     if (error.isAiError) {
//       console.error("AI API error:", error.details || error.message);
//       return res.status(500).json({ error: error.message });
//     }

//     console.error("Ask endpoint error:", error);
//     return res.status(500).json({ error: "Failed to process question" });
//   }
// });

// app.get("/", (_req, res) => {
//   res.json({ message: "JWT Authentication + AI Q&A API is running" });
// });

// app.listen(PORT, () => {
//   console.log(`Server running on http://localhost:${PORT}`);
// });
