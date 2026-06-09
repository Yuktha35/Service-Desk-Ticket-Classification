import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

// Initialize environment variables from .env file (essential for localhost)
dotenv.config();

import { predictTicketAttributes, generateLocalAssistantResponse } from "./src/ml/models";
import { User, Ticket, ChatSession, AuditLog, DashboardStats, AppSettings, Message, Attachment } from "./src/types/index";

// Database File Path
const DB_FILE = path.join(process.cwd(), "data.json");

// Default initial state for DB if it doesn't exist
const DEFAULT_DB = {
  users: [
    { id: "u-1", email: "admin@company.com", name: "Sarah Jenkins", role: "Administrator", originalRole: "Administrator", department: "IT Infrastructure", createdAt: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString() },
    { id: "u-2", email: "agent@company.com", name: "David Miller", role: "Agent", originalRole: "Agent", department: "End User Support", createdAt: new Date(Date.now() - 25 * 24 * 3600 * 1000).toISOString() },
    { id: "u-3", email: "user@company.com", name: "Alex Rover", role: "End User", originalRole: "End User", department: "Marketing", createdAt: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString() }
  ],
  passwords: {
    "admin@company.com": "password123",
    "agent@company.com": "password123",
    "user@company.com": "password123"
  },
  settings: {
    theme: "system",
    aiModel: "gemini-3.5-flash",
    responseLength: "detailed",
    confidenceThreshold: 75,
    notifications: { email: true, push: false },
    security: { twoFactor: false, sessionTimeout: 30 }
  },
  tickets: [
    {
      id: "TKT-1001",
      title: "My Outlook email application keeps crashing constantly",
      description: "My Outlook email application keeps crashing constantly since the last Windows 11 system patch update. I cannot send or receive emails and cannot load calendar.",
      status: "Open",
      createdBy: "Alex Rover",
      createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      category: "Software Issue",
      priority: "Medium",
      sentiment: "Frustrated / Irritated",
      confidence: 97,
      assignmentGroup: "End User Support",
      rootCause: "Corrupted Outlook OST local data cache file or conflict with latest KB Windows update patch.",
      solutions: [
        "Launch Outlook in Safe Mode (outlook.exe /safe).",
        "Recreate the offline Outlook Data File (.ost file) by deleting references under Local AppData.",
        "Run Office Quick Repair via Control panel."
      ]
    },
    {
      id: "TKT-1002",
      title: "CRITICAL: The production database server is offline",
      description: "CRITICAL: The production database server is completely offline and returning HTTP 500 server errors to all clients. Crucial finance dashboard is down and customer payment portal is broken, database connections timing out.",
      status: "In Progress",
      createdBy: "Sarah Jenkins",
      createdAt: new Date(Date.now() - 3.5 * 3600 * 1000).toISOString(),
      category: "Infrastructure Server",
      priority: "Critical",
      sentiment: "Frustrated / Irritated",
      confidence: 99,
      assignmentGroup: "DevOps & SRE Group",
      rootCause: "Primary logical volume on production server ran out of disk partition storage space (100% full due to heavy system runtime logs and audit entries).",
      solutions: [
        "Scale up database instance disk allocation instantly.",
        "Truncate non-essential test log database tables and clear old files from server mount /var/log.",
        "Failover database cluster to standby read/write replica node."
      ]
    },
    {
      id: "TKT-1003",
      title: "SSO credentials request for active directory integrations",
      description: "Forgot my login password to Jira and cannot access active sprints. Need my accounts credentials reset, screen shows login lock.",
      status: "Resolved",
      createdBy: "Alex Rover",
      createdAt: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
      category: "Identity & Accounts",
      priority: "Low",
      sentiment: "Neutral / Professional",
      confidence: 95,
      assignmentGroup: "Access Management Team",
      rootCause: "Exceeded maximum failed password entry attempts leading to active directory account lock.",
      solutions: [
        "Perform a verified Active Directory (AD) unlock for the employee.",
        "Trigger identity verification prompt via OKTA or SMS 2FA to reset credentials.",
        "Submit fresh system registration log once unlocked."
      ]
    }
  ],
  chats: [
    {
      id: "chat-01",
      title: "Outlook App Crash Analysis",
      createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(),
      userId: "u-3",
      mode: "classification",
      messages: [
        { id: "m-1", role: "user", content: "My Outlook email application keeps crashing constantly since the last Windows 11 system patch update. I cannot send or receive emails and cannot load calendar.", createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString() },
        {
          id: "m-2",
          role: "assistant",
          content: "I have successfully analyzed this ticket submission. Here is the automated classification, predicted priority, sentiment diagnostics, and dynamic solution path:",
          createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000 + 1000).toISOString(),
          isClassification: true,
          classificationData: {
            category: "Software Issue",
            priority: "Medium",
            sentiment: "Frustrated / Irritated",
            assignmentGroup: "End User Support",
            confidence: 97,
            rootCause: "Corrupted Outlook OST local data cache file or conflict with latest KB Windows update patch.",
            solutions: [
              "Launch Outlook in Safe Mode (outlook.exe /safe).",
              "Recreate the offline Outlook Data File (.ost file) by deleting references under Local AppData.",
              "Run Office Quick Repair via Control panel."
            ],
            articles: ["KB-1049: Troubleshoot Outlook OST Cache Issues", "KB-3302: Reset Office App Mail Profiles"]
          }
        }
      ]
    }
  ],
  auditLogs: [
    { id: "log-1", userId: "u-1", userName: "Sarah Jenkins", action: "System Boot", details: "AI ticket classification models trained on centroid dataset securely.", timestamp: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString() },
    { id: "log-2", userId: "u-3", userName: "Alex Rover", action: "Ticket Classified", details: "Ticket TKT-1001 classified as Software Issue with 97% confidence score.", timestamp: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString() }
  ],
  notifications: [
    { id: "nt-1", userId: "u-2", title: "Welcome Agent!", message: "Get ready to handle assigned tickets cleanly.", isRead: false, createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString() },
    { id: "nt-2", userId: "u-3", title: "Ticket Submitted Successfully", message: "Ticket TKT-1001 has been registered and analyzed by ML classifier.", isRead: true, createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString() }
  ],
  analytics: {
    aiUsageSeconds: 2470,
    accuracyTrend: 96.4
  }
};

// Ensure data existence on disk
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const dbCopy = { ...DEFAULT_DB };
      fs.writeFileSync(DB_FILE, JSON.stringify(dbCopy, null, 2));
      return dbCopy;
    }
    const data = fs.readFileSync(DB_FILE, "utf-8");
    const db = JSON.parse(data);
    
    // Safety migrations for retrofitting existing data
    if (!db.notifications) {
      db.notifications = [];
    }
    if (!db.users) {
      db.users = [];
    }
    db.users.forEach((u: any) => {
      if (u.isActive === undefined) {
        u.isActive = true;
      }
      if (u.email === "admin@company.com") {
        u.originalRole = "Administrator";
      } else if (u.email === "agent@company.com") {
        u.originalRole = "Agent";
      } else if (u.email === "user@company.com") {
        u.originalRole = "End User";
      } else if (u.originalRole === undefined) {
        u.originalRole = u.role;
      }
    });
    return db;
  } catch (error) {
    console.error("Error reading database file", error);
    return DEFAULT_DB;
  }
}

function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error writing database file", error);
  }
}

// Lazy Initialize Gemini API Client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== "MY_GEMINI_API_KEY") {
      geminiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
      console.log("Gemini API Client initialized successfully server-side.");
    } else {
      console.warn("GEMINI_API_KEY is missing or invalid. Utilizing local fallback Machine Learning models.");
    }
  }
  return geminiClient;
}

// Durable helper function to execute Gemini API calls with exponential backoff and backup model fallback
async function safeGenerateContent(gemini: GoogleGenAI, params: any): Promise<any> {
  const modelsToTry = [
    params.model || "gemini-3.5-flash",
    "gemini-flash-latest",
    "gemini-3.1-flash-lite"
  ];
  let lastError: any = null;

  for (const modelName of modelsToTry) {
    let attempt = 0;
    const maxRetries = 3;
    let delayMs = 1000;

    console.log(`Attempting Gemini generation using model: ${modelName}`);

    while (attempt < maxRetries) {
      try {
        const currentParams = { ...params, model: modelName };
        const response = await gemini.models.generateContent(currentParams);
        return response;
      } catch (err: any) {
        attempt++;
        lastError = err;
        const errMessage = err?.message || (typeof err === "object" ? JSON.stringify(err) : String(err));
        console.warn(`Gemini generation attempt ${attempt} for model ${modelName} failed/busy. Error: ${errMessage}`);

        if (attempt >= maxRetries) {
          break; // Try next model fallback
        }

        const backoff = delayMs * Math.pow(2, attempt - 1) * (0.8 + Math.random() * 0.4);
        console.log(`Waiting ${Math.round(backoff)}ms before retry ${attempt + 1}...`);
        await new Promise(resolve => setTimeout(resolve, backoff));
      }
    }
  }

  console.error("All Gemini model generation attempts exhausted and failed.", lastError);
  throw lastError;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Set up JSON body parser with generous limit for holding base64 file payloads
  app.use(express.json({ limit: "50mb" }));

  // REST API Routes
  
  // A. AUTH ENDPOINTS
  app.post("/api/auth/login", (req, res) => {
    const { email, password } = req.body;
    const db = readDB();
    const user = db.users.find((u: any) => u.email === email);
    const validPassword = db.passwords[email];

    if (user && validPassword === password) {
      // Create session key
      const token = `mock-jwt-token-for-${user.id}-${Date.now()}`;
      
      // Log audit
      const newLog: AuditLog = {
        id: `log-${Date.now()}`,
        userId: user.id,
        userName: user.name,
        action: "User Authentication",
        details: `Successful logging into account as custom ${user.role} role.`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(newLog);
      writeDB(db);

      res.json({ success: true, token, user });
    } else {
      res.status(401).json({ success: false, message: "Invalid corporate credentials. Please try again." });
    }
  });

  app.post("/api/auth/register", (req, res) => {
    const { email, password, name, department, role } = req.body;
    const db = readDB();
    
    if (db.passwords[email]) {
      return res.status(400).json({ success: false, message: "An employee account with this email already exists." });
    }

    const newUser: User = {
      id: `u-${Date.now()}`,
      email,
      name,
      role: role || "End User",
      originalRole: role || "End User",
      department: department || "Operations",
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    db.passwords[email] = password;

    const newLog: AuditLog = {
      id: `log-${Date.now()}`,
      userId: newUser.id,
      userName: newUser.name,
      action: "Account Creation",
      details: `Registered profile inside Smart Service Desk under department ${newUser.department}.`,
      timestamp: new Date().toISOString()
    };
    db.auditLogs.unshift(newLog);
    writeDB(db);

    res.json({ success: true, user: newUser, token: `mock-jwt-token-for-${newUser.id}-${Date.now()}` });
  });

  app.post("/api/auth/reset-password", (req, res) => {
    const { email, password } = req.body;
    const db = readDB();

    if (db.passwords[email]) {
      db.passwords[email] = password;
      
      const user = db.users.find((u: any) => u.email === email);
      const newLog: AuditLog = {
        id: `log-${Date.now()}`,
        userId: user ? user.id : "unknown",
        userName: user ? user.name : email,
        action: "Password Reset",
        details: "Assigned fresh security password code credentials to corporate account.",
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(newLog);
      writeDB(db);
      return res.json({ success: true, message: "Secret credentials password updated successfully." });
    } else {
      return res.status(404).json({ success: false, message: "No employee found registered with this email address." });
    }
  });

  // NEW PROFILE UPDATE ENDPOINT
  app.put("/api/user/profile", (req, res) => {
    const { userId, name, password, profileImage } = req.body;
    const db = readDB();
    const userIndex = db.users.findIndex((u: any) => u.id === userId);

    if (userIndex !== -1) {
      const user = db.users[userIndex];
      const oldName = user.name;
      
      if (name) {
        user.name = name;
      }
      if (profileImage !== undefined) {
        user.profileImage = profileImage;
      }
      if (password) {
        db.passwords[user.email] = password;
      }

      // Add audit log for profile change
      const audit: AuditLog = {
        id: `log-${Date.now()}`,
        userId: user.id,
        userName: user.name,
        action: "Profile Update",
        details: `Updated details. ${password ? 'Updated password.' : ''} ${name && name !== oldName ? `Changed nickname to "${name}".` : ''} ${profileImage ? 'Updated avatar image asset.' : ''}`,
        timestamp: new Date().toISOString()
      };
      
      db.auditLogs.unshift(audit);
      writeDB(db);

      res.json({ success: true, user });
    } else {
      res.status(404).json({ success: false, message: "User account session registration not found." });
    }
  });

  // B. SETTINGS & APP PREFERENCES
  app.get("/api/settings", (req, res) => {
    const db = readDB();
    res.json(db.settings || DEFAULT_DB.settings);
  });

  app.put("/api/settings", (req, res) => {
    const db = readDB();
    db.settings = { ...db.settings, ...req.body };
    writeDB(db);
    res.json({ success: true, settings: db.settings });
  });

  // C. TICKETS CRUD & RETRIEVAL
  app.get("/api/tickets", (req, res) => {
    const db = readDB();
    res.json(db.tickets);
  });

  app.post("/api/tickets", (req, res) => {
    const { title, description, createdBy, attachmentName } = req.body;
    const db = readDB();

    // Trigger local ML model preprocessor pipeline!
    const mlAnalysis = predictTicketAttributes(title + " " + description);

    const newId = `TKT-${1000 + db.tickets.length + 1}`;
    const newTicket: Ticket = {
      id: newId,
      title,
      description,
      status: "Open",
      createdBy: createdBy || "Alex Rover",
      createdAt: new Date().toISOString(),
      category: mlAnalysis.category,
      priority: mlAnalysis.priority,
      sentiment: mlAnalysis.sentiment,
      confidence: mlAnalysis.confidence,
      assignmentGroup: mlAnalysis.assignmentGroup,
      rootCause: mlAnalysis.rootCause,
      solutions: mlAnalysis.solutions,
      attachmentName: attachmentName || undefined
    };

    db.tickets.unshift(newTicket);

    const audit: AuditLog = {
      id: `log-${Date.now()}`,
      userId: "system",
      userName: "Smart ML Classifier",
      action: "Ticket Submited",
      details: `Generated prediction profile for ticket ${newId}. Recommended category: ${mlAnalysis.category} (${mlAnalysis.confidence}% score).`,
      timestamp: new Date().toISOString()
    };
    db.auditLogs.unshift(audit);
    writeDB(db);

    res.json({ success: true, ticket: newTicket, mlAnalysis });
  });

  app.put("/api/tickets/:id/resolve", (req, res) => {
    const { id } = req.params;
    const { resolutionNotes, solverName } = req.body;
    const db = readDB();
    const ticketIdx = db.tickets.findIndex((t: any) => t.id === id);

    if (ticketIdx !== -1) {
      db.tickets[ticketIdx].status = "Resolved";
      db.tickets[ticketIdx].resolutionNotes = resolutionNotes || "Resolved via Agent console support portal.";
      
      const creatorName = db.tickets[ticketIdx].createdBy;
      const creatorUser = db.users.find((u: any) => u.name === creatorName);
      if (creatorUser) {
        db.notifications.unshift({
          id: `nt-${Date.now()}`,
          userId: creatorUser.id,
          title: "Ticket Resolved!",
          message: `Your support ticket ${id} has been marked as Resolved.`,
          isRead: false,
          createdAt: new Date().toISOString(),
          ticketId: id
        });
      }

      const audit: AuditLog = {
        id: `log-${Date.now()}`,
        userId: "agent",
        userName: solverName || "Support Agent",
        action: "Ticket Resolved",
        details: `Ticket record status ${id} marked completed and resolved. Notes: ${resolutionNotes || 'None'}`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(audit);
      writeDB(db);
      res.json({ success: true, ticket: db.tickets[ticketIdx] });
    } else {
      res.status(404).json({ success: false, message: "Ticket lookup ID not found." });
    }
  });

  // ADMIN ASSIGN TICKET
  app.put("/api/tickets/:id/assign", (req, res) => {
    const { id } = req.params;
    const { agentId, agentName, assignerName } = req.body;
    const db = readDB();
    const ticketIdx = db.tickets.findIndex((t: any) => t.id === id);

    if (ticketIdx !== -1) {
      if (agentId === "unassign" || !agentId) {
        db.tickets[ticketIdx].assignedAgentId = null;
        db.tickets[ticketIdx].assignedAgentName = null;
        db.tickets[ticketIdx].status = "Open";

        const audit: AuditLog = {
          id: `log-${Date.now()}`,
          userId: "admin",
          userName: assignerName || "Support Administrator",
          action: "Ticket Unassigned",
          details: `Unassigned ticket ${id}. Status set back to Open.`,
          timestamp: new Date().toISOString()
        };
        db.auditLogs.unshift(audit);
        writeDB(db);
        return res.json({ success: true, ticket: db.tickets[ticketIdx] });
      }

      db.tickets[ticketIdx].assignedAgentId = agentId;
      db.tickets[ticketIdx].assignedAgentName = agentName;
      db.tickets[ticketIdx].status = "In Progress";

      // Set notifications for the agent
      db.notifications.unshift({
        id: `nt-${Date.now()}-ag`,
        userId: agentId,
        title: "New Incident Assigned",
        message: `You have been assigned to troubleshoot ticket ${id}: "${db.tickets[ticketIdx].title}"`,
        isRead: false,
        createdAt: new Date().toISOString(),
        ticketId: id
      });

      // Set notifications for the submitter
      const creatorName = db.tickets[ticketIdx].createdBy;
      const creatorUser = db.users.find((u: any) => u.name === creatorName);
      if (creatorUser) {
        db.notifications.unshift({
          id: `nt-${Date.now()}-usr`,
          userId: creatorUser.id,
          title: "Agent Assigned",
          message: `Representative ${agentName} has been assigned to your ticket ${id}.`,
          isRead: false,
          createdAt: new Date().toISOString(),
          ticketId: id
        });
      }

      const audit: AuditLog = {
        id: `log-${Date.now()}`,
        userId: "admin",
        userName: assignerName || "Support Administrator",
        action: "Ticket Assigned",
        details: `Assigned ticket ${id} to agent "${agentName}" (${agentId}). Status set to In Progress.`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(audit);
      writeDB(db);
      res.json({ success: true, ticket: db.tickets[ticketIdx] });
    } else {
      res.status(404).json({ success: false, message: "Ticket not found." });
    }
  });

  // AGENT OR ADMIN ESCALATE TICKET
  app.put("/api/tickets/:id/escalate", (req, res) => {
    const { id } = req.params;
    const { reason, requestedByName } = req.body;
    const db = readDB();
    const ticketIdx = db.tickets.findIndex((t: any) => t.id === id);

    if (ticketIdx !== -1) {
      db.tickets[ticketIdx].escalationRequested = true;
      db.tickets[ticketIdx].escalationReason = reason || "Escalation requested to senior engineers.";
      db.tickets[ticketIdx].priority = "Critical"; // Escalate updates priority

      // Notify Administrators
      db.users.filter((u: any) => u.role === "Administrator").forEach((admin: any) => {
        db.notifications.unshift({
          id: `nt-${Date.now()}-esc-${admin.id}`,
          userId: admin.id,
          title: "Escalation Requested!",
          message: `Escalation requested on ticket ${id} by ${requestedByName || 'Agent'}. Reason: ${reason || 'Not specified'}.`,
          isRead: false,
          createdAt: new Date().toISOString(),
          ticketId: id
        });
      });

      const audit: AuditLog = {
        id: `log-${Date.now()}`,
        userId: "agent",
        userName: requestedByName || "Support Personnel",
        action: "Ticket Escalated",
        details: `Requested emergency escalation for ticket ${id}. Severity raised to CRITICAL. Reason: "${reason}"`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(audit);
      writeDB(db);
      res.json({ success: true, ticket: db.tickets[ticketIdx] });
    } else {
      res.status(404).json({ success: false, message: "Ticket log find failure." });
    }
  });

  // CLOSE TICKET (Updates to Closed)
  app.put("/api/tickets/:id/close", (req, res) => {
    const { id } = req.params;
    const { closedBy } = req.body;
    const db = readDB();
    const ticketIdx = db.tickets.findIndex((t: any) => t.id === id);

    if (ticketIdx !== -1) {
      db.tickets[ticketIdx].status = "Closed";

      const creatorName = db.tickets[ticketIdx].createdBy;
      const creatorUser = db.users.find((u: any) => u.name === creatorName);
      if (creatorUser) {
        db.notifications.unshift({
          id: `nt-${Date.now()}-close`,
          userId: creatorUser.id,
          title: "Ticket Closed",
          message: `Your ticket ${id} is marked as completely Closed.`,
          isRead: false,
          createdAt: new Date().toISOString(),
          ticketId: id
        });
      }

      const audit: AuditLog = {
        id: `log-${Date.now()}`,
        userId: "system",
        userName: closedBy || "Operator",
        action: "Ticket Closed",
        details: `Support incident ${id} has been fully closed. No further modifications expected.`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(audit);
      writeDB(db);
      res.json({ success: true, ticket: db.tickets[ticketIdx] });
    } else {
      res.status(404).json({ success: false, message: "Ticket lookup failure." });
    }
  });

  // REOPEN TICKET (Updates state back to Open)
  app.put("/api/tickets/:id/reopen", (req, res) => {
    const { id } = req.params;
    const { reopenedBy } = req.body;
    const db = readDB();
    const ticketIdx = db.tickets.findIndex((t: any) => t.id === id);

    if (ticketIdx !== -1) {
      db.tickets[ticketIdx].status = "Open";
      db.tickets[ticketIdx].escalationRequested = false;
      db.tickets[ticketIdx].resolutionNotes = undefined;

      // Notify agent if assigned
      if (db.tickets[ticketIdx].assignedAgentId) {
        db.notifications.unshift({
          id: `nt-${Date.now()}-reopen-ag`,
          userId: db.tickets[ticketIdx].assignedAgentId,
          title: "Ticket Reopened!",
          message: `The user has reopened ticket ${id} as unsatisfied.`,
          isRead: false,
          createdAt: new Date().toISOString(),
          ticketId: id
        });
      }

      const audit: AuditLog = {
        id: `log-${Date.now()}`,
        userId: "user",
        userName: reopenedBy || "End User Profile",
        action: "Ticket Reopened",
        details: `Incident ${id} has been reopened. Status reset to Open.`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(audit);
      writeDB(db);
      res.json({ success: true, ticket: db.tickets[ticketIdx] });
    } else {
      res.status(404).json({ success: false, message: "Ticket lookup failure." });
    }
  });

  // UPDATE TICKET DETAILS (E.G. PROGRESS NOTES)
  app.put("/api/tickets/:id/status", (req, res) => {
    const { id } = req.params;
    const { status, notes, resolutionNotes, modifierName } = req.body;
    const db = readDB();
    const ticketIdx = db.tickets.findIndex((t: any) => t.id === id);

    if (ticketIdx !== -1) {
      db.tickets[ticketIdx].status = status || db.tickets[ticketIdx].status;
      if (notes !== undefined) {
        db.tickets[ticketIdx].notes = notes;
      }
      if (resolutionNotes !== undefined) {
        db.tickets[ticketIdx].resolutionNotes = resolutionNotes;
      }

      const audit: AuditLog = {
        id: `log-${Date.now()}`,
        userId: "operator",
        userName: modifierName || "Support Desk",
        action: "Ticket Updated",
        details: `Status tracking update on incident ${id}: Status="${db.tickets[ticketIdx].status}"`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(audit);
      writeDB(db);
      res.json({ success: true, ticket: db.tickets[ticketIdx] });
    } else {
      res.status(404).json({ success: false, message: "Ticket not found." });
    }
  });

  // SEND TICKET MESSAGE (Direct Agent <-> Client ticket comments)
  app.post("/api/tickets/:id/messages", (req, res) => {
    const { id } = req.params;
    const { senderId, senderName, senderRole, content, attachments } = req.body;
    const db = readDB();
    const ticketIdx = db.tickets.findIndex((t: any) => t.id === id);

    if (ticketIdx !== -1) {
      if (!db.tickets[ticketIdx].messages) {
        db.tickets[ticketIdx].messages = [];
      }

      const newMessage = {
        id: `msg-${Date.now()}`,
        senderId,
        senderName,
        senderRole,
        content,
        createdAt: new Date().toISOString(),
        attachments: attachments || undefined
      };

      db.tickets[ticketIdx].messages.push(newMessage);

      // Trigger notifications for appropriate recipe
      const creatorName = db.tickets[ticketIdx].createdBy;
      const creatorUser = db.users.find((u: any) => u.name === creatorName);
      const assignedAgentId = db.tickets[ticketIdx].assignedAgentId;

      if (senderRole === "End User") {
        // Send notification to Assigned Agent if exists
        if (assignedAgentId) {
          db.notifications.unshift({
            id: `nt-${Date.now()}-msg-ag`,
            userId: assignedAgentId,
            title: "New Ticket Message",
            message: `${senderName} commented on assigned ticket ${id}`,
            isRead: false,
            createdAt: new Date().toISOString(),
            ticketId: id
          });
        }
      } else {
        // Send notification to Client Submitter
        if (creatorUser) {
          db.notifications.unshift({
            id: `nt-${Date.now()}-msg-usr`,
            userId: creatorUser.id,
            title: "Support Update Received",
            message: `${senderName} (${senderRole}) sent message on ticket ${id}`,
            isRead: false,
            createdAt: new Date().toISOString(),
            ticketId: id
          });
        }
      }

      writeDB(db);
      res.json({ success: true, message: newMessage, ticket: db.tickets[ticketIdx] });
    } else {
      res.status(404).json({ success: false, message: "Ticket lookup failure." });
    }
  });

  // GET NOTIFICATIONS FOR LOGGED IN ACCOUNT
  app.get("/api/notifications", (req, res) => {
    const { userId } = req.query;
    const db = readDB();
    if (!userId) {
      return res.status(400).json({ success: false, message: "userId is required." });
    }
    const list = (db.notifications || []).filter((n: any) => n.userId === String(userId));
    res.json(list);
  });

  // MARK NOTIFICATION AS READ
  app.put("/api/notifications/:id/read", (req, res) => {
    const { id } = req.params;
    const db = readDB();
    const idx = (db.notifications || []).findIndex((n: any) => n.id === id);

    if (idx !== -1) {
      db.notifications[idx].isRead = true;
      writeDB(db);
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false, message: "Notification not found." });
    }
  });

  // MARK ALL NOTIFICATIONS AS READ FOR USER
  app.post("/api/notifications/read-all", (req, res) => {
    const { userId } = req.body;
    const db = readDB();
    if (!userId) {
      return res.status(400).json({ success: false, message: "userId parameter is required." });
    }
    
    let updated = false;
    db.notifications = (db.notifications || []).map((n: any) => {
      if (n.userId === String(userId) && !n.isRead) {
        updated = true;
        return { ...n, isRead: true };
      }
      return n;
    });

    if (updated) {
      writeDB(db);
    }
    res.json({ success: true });
  });

  // D. AUDIT LOGS
  app.get("/api/audit-logs", (req, res) => {
    const db = readDB();
    res.json(db.auditLogs);
  });

  // E. DASHBOARD STATS
  app.get("/api/dashboard/stats", (req, res) => {
    const db = readDB();
    const tickets = db.tickets || [];
    
    // Process core dashboard analytics aggregate metrics
    const totalCount = tickets.length;
    const openCount = tickets.filter((t: any) => t.status === "Open" || t.status === "In Progress").length;
    const resolvedCount = tickets.filter((t: any) => t.status === "Resolved" || t.status === "Closed").length;
    const criticalCount = tickets.filter((t: any) => t.priority === "Critical" && t.status !== "Resolved" && t.status !== "Closed").length;

    // AI metric counters
    const avgConfidence = tickets.length > 0
      ? Math.round(tickets.reduce((acc: number, t: any) => acc + (t.confidence || 90), 0) / tickets.length)
      : 96.4;

    // Build category distribution counts
    const counts: { [key: string]: number } = {};
    tickets.forEach((t: any) => {
      counts[t.category] = (counts[t.category] || 0) + 1;
    });
    const categoryDistribution = Object.keys(counts).map(cat => ({
      name: cat,
      value: counts[cat]
    }));

    // Standard fallback default if no items
    if (categoryDistribution.length === 0) {
      categoryDistribution.push({ name: "Software Issue", value: 4 });
      categoryDistribution.push({ name: "Network & Access", value: 3 });
      categoryDistribution.push({ name: "Identity & Accounts", value: 3 });
    }

    // Ticket Raised vs Resolved Trends (Last 5 months representation)
    const ticketTrends = [
      { month: "Jan", raised: 18, resolved: 14 },
      { month: "Feb", raised: 25, resolved: 22 },
      { month: "Mar", raised: 32, resolved: 28 },
      { month: "Apr", raised: 28, resolved: 30 },
      { month: "May", raised: 42, resolved: 36 },
      { month: "Jun", raised: totalCount + 10, resolved: resolvedCount + 8 }
    ];

    // Combine into final stats object with manual administrative overrides
    const stats: DashboardStats = {
      totalTickets: db.analytics?.totalTicketsOverride !== undefined ? Number(db.analytics.totalTicketsOverride) : totalCount,
      openTickets: db.analytics?.openTicketsOverride !== undefined ? Number(db.analytics.openTicketsOverride) : openCount,
      resolvedTickets: db.analytics?.resolvedTicketsOverride !== undefined ? Number(db.analytics.resolvedTicketsOverride) : resolvedCount,
      criticalTickets: db.analytics?.criticalTicketsOverride !== undefined ? Number(db.analytics.criticalTicketsOverride) : criticalCount,
      accuracy: db.analytics?.accuracyOverride !== undefined ? Number(db.analytics.accuracyOverride) : avgConfidence,
      aiUsageSeconds: db.analytics?.aiUsageSeconds !== undefined ? Number(db.analytics.aiUsageSeconds) : (db.analytics?.aiUsageSeconds || 2470),
      categoryDistribution: db.analytics?.categoryDistribution || categoryDistribution,
      ticketTrends: db.analytics?.ticketTrends || ticketTrends,
      recentActivity: db.auditLogs.slice(0, 10).map((log: any) => ({
        id: log.id,
        user: log.userName,
        action: log.action + ": " + log.details,
        time: log.timestamp,
        type: log.action.includes("Ticket") ? "ticket" : log.action.includes("Auth") ? "auth" : "system"
      }))
    };

    res.json(stats);
  });

  // PUT DASHBOARD OVERRIDES
  app.put("/api/dashboard/stats/config", (req, res) => {
    const { 
      totalTicketsOverride, 
      openTicketsOverride, 
      resolvedTicketsOverride, 
      criticalTicketsOverride, 
      accuracyOverride, 
      aiUsageSeconds,
      categoryDistribution,
      ticketTrends
    } = req.body;
    
    const db = readDB();
    if (!db.analytics) {
      db.analytics = {};
    }
    
    if (totalTicketsOverride !== undefined) db.analytics.totalTicketsOverride = totalTicketsOverride;
    if (openTicketsOverride !== undefined) db.analytics.openTicketsOverride = openTicketsOverride;
    if (resolvedTicketsOverride !== undefined) db.analytics.resolvedTicketsOverride = resolvedTicketsOverride;
    if (criticalTicketsOverride !== undefined) db.analytics.criticalTicketsOverride = criticalTicketsOverride;
    if (accuracyOverride !== undefined) db.analytics.accuracyOverride = accuracyOverride;
    if (aiUsageSeconds !== undefined) db.analytics.aiUsageSeconds = aiUsageSeconds;
    if (categoryDistribution !== undefined) db.analytics.categoryDistribution = categoryDistribution;
    if (ticketTrends !== undefined) db.analytics.ticketTrends = ticketTrends;
    
    const audit = {
      id: `log-${Date.now()}`,
      userId: "admin",
      userName: "Security Authority",
      action: "Dashboard Stats Edited",
      details: "Database dashboard configuration parameters successfully edited by administrative supervisor.",
      timestamp: new Date().toISOString()
    };
    db.auditLogs.unshift(audit);
    writeDB(db);
    res.json({ success: true, analytics: db.analytics });
  });

  // POST RESET DASHBOARD TELEMETRY
  app.post("/api/dashboard/stats/reset", (req, res) => {
    const db = readDB();
    if (db.analytics) {
      delete db.analytics.totalTicketsOverride;
      delete db.analytics.openTicketsOverride;
      delete db.analytics.resolvedTicketsOverride;
      delete db.analytics.criticalTicketsOverride;
      delete db.analytics.accuracyOverride;
      db.analytics.aiUsageSeconds = 2470;
      delete db.analytics.categoryDistribution;
      delete db.analytics.ticketTrends;
    }
    
    const audit = {
      id: `log-${Date.now()}`,
      userId: "admin",
      userName: "Security Authority",
      action: "Dashboard Stats Reset",
      details: "Database dashboard configuration parameters reset to auto-calculated telemetry values.",
      timestamp: new Date().toISOString()
    };
    db.auditLogs.unshift(audit);
    writeDB(db);
    res.json({ success: true, message: "Dashboard telemetry reset successfully." });
  });

  // GET ALL USERS (FOR RBAC BOARD)
  app.get("/api/users", (req, res) => {
    const db = readDB();
    res.json(db.users || []);
  });

  // ADMIN CREATE USER
  app.post("/api/admin/users", (req, res) => {
    const { email, password, name, department, role, isActive } = req.body;
    const db = readDB();

    if (db.passwords[email]) {
      return res.status(400).json({ success: false, message: "A corporate user with this email already exists." });
    }

    const newUser = {
      id: `u-${Date.now()}`,
      email,
      name,
      role: role || "End User",
      department: department || "Marketing",
      createdAt: new Date().toISOString(),
      isActive: isActive !== undefined ? isActive : true
    };

    db.users.push(newUser);
    db.passwords[email] = password || "password123";

    const audit = {
      id: `log-${Date.now()}`,
      userId: "admin",
      userName: "Security Authority",
      action: "Admin Created User",
      details: `Administrative account creation: "${name}" (${role}) under "${department}".`,
      timestamp: new Date().toISOString()
    };
    db.auditLogs.unshift(audit);
    writeDB(db);

    res.json({ success: true, user: newUser });
  });

  // ADMIN UPDATE USER (Includes Activate/Deactivate Toggle)
  app.put("/api/admin/users/:id", (req, res) => {
    const { id } = req.params;
    const { name, email, role, department, isActive, password } = req.body;
    const db = readDB();
    const userIndex = db.users.findIndex((u: any) => u.id === id);

    if (userIndex !== -1) {
      const oldEmail = db.users[userIndex].email;
      
      db.users[userIndex].name = name || db.users[userIndex].name;
      db.users[userIndex].email = email || db.users[userIndex].email;
      db.users[userIndex].role = role || db.users[userIndex].role;
      db.users[userIndex].department = department || db.users[userIndex].department;
      if (isActive !== undefined) {
        db.users[userIndex].isActive = isActive;
      }

      // Update password database if changed
      if (password) {
        db.passwords[db.users[userIndex].email] = password;
      } else if (email && email !== oldEmail) {
        // Carry password over to new email key
        db.passwords[email] = db.passwords[oldEmail] || "password123";
        delete db.passwords[oldEmail];
      }

      const audit = {
        id: `log-${Date.now()}`,
        userId: "admin",
        userName: "Security Authority",
        action: "Admin Updated User",
        details: `Administrative details update for user "${db.users[userIndex].name}". Status Active: ${db.users[userIndex].isActive}.`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(audit);
      writeDB(db);

      res.json({ success: true, user: db.users[userIndex] });
    } else {
      res.status(404).json({ success: false, message: "User not found in system registers." });
    }
  });

  // ADMIN DELETE USER
  app.delete("/api/admin/users/:id", (req, res) => {
    const { id } = req.params;
    const db = readDB();
    const userIndex = db.users.findIndex((u: any) => u.id === id);

    if (userIndex !== -1) {
      const removedUser = db.users[userIndex];
      db.users.splice(userIndex, 1);
      delete db.passwords[removedUser.email];

      const audit = {
        id: `log-${Date.now()}`,
        userId: "admin",
        userName: "Security Authority",
        action: "Admin Deleted User",
        details: `Deleted employee account: "${removedUser.name}" (${removedUser.email}).`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(audit);
      writeDB(db);

      res.json({ success: true, message: "User record successfully removed." });
    } else {
      res.status(404).json({ success: false, message: "Specified user key not found." });
    }
  });

  // PUT USER ROLE UPDATE (FOR RBAC CONTROL BOARD / SIMULATOR)
  app.put("/api/user/role", (req, res) => {
    const { userId, role } = req.body;
    const db = readDB();
    const userIndex = db.users.findIndex((u: any) => u.id === userId);
    
    if (userIndex !== -1) {
      const originalRole = db.users[userIndex].originalRole || db.users[userIndex].role;
      
      // Enforce Clearance Tier Simulator restrictions
      if (originalRole === "End User" && (role === "Administrator" || role === "Agent")) {
        return res.status(403).json({ success: false, message: "Security restriction: End Users cannot access Administrator or Agent clearance roles." });
      }
      if (originalRole === "Agent" && role === "Administrator") {
        return res.status(403).json({ success: false, message: "Security restriction: Agents cannot access Administrator clearance role." });
      }

      db.users[userIndex].role = role;
      
      const audit = {
        id: `log-${Date.now()}`,
        userId: "admin",
        userName: "Security Authority",
        action: "User Role Updated",
        details: `Assigned user "${db.users[userIndex].name}" corporate clearance tier level: "${role}".`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(audit);
      writeDB(db);
      res.json({ success: true, user: db.users[userIndex] });
    } else {
      res.status(404).json({ success: false, message: "Specified user lookup key not found." });
    }
  });

  // F. FILE UPLOAD & PARSING
  app.post("/api/upload", (req, res) => {
    const { name, type, size, base64Data, url } = req.body;

    // Simulate structured file content extraction, OCR or Web Scraper
    let parsedContent = "";
    
    if (url) {
      parsedContent = `[URL Parser Results from ${url}]
Title: Company Knowledge Hub Portal
Excerpt: Global Access Gateway provides access points for OKTA, remote VPN integration, and standard software downloads for employees. Active directory licenses can be renewed at security rosters.
Key Terms: SSO, VPN, credentials, unlock.`;
    } else {
      const extension = name.split(".").pop()?.toLowerCase();
      
      switch (extension) {
        case "csv":
          parsedContent = `[CSV Formatted Table Extract: ${name}]
Row 1: ID, EmployeeName, TicketType, Text, Priority
Row 2: INC-5501, Alex Rover, Software, 'Slack fails to launch properly on macOS Monterey', Medium
Row 3: INC-5502, Jane Vance, Access, 'OKTA 2FA passcode not received on cellular network', High
Row 4: INC-5503, David Smith, Database, 'SQL connection pool exhaustion on analytics-server-02', Critical`;
          break;
          
        case "pdf":
          parsedContent = `[PDF Document Text Content: ${name}]
Page 1 Summary: Enterprise System Onboarding Guide.
IT Equipment provisioning details: Standard hardware comprises Apple MacBook Pro 14/16-inch M3 Pro or Lenovo ThinkPad T14. Identity access control profiles are provisioned using Active Directory corporate domains via enterprise single-sign on (SSO). Security incidents must undergo SecOps review instantly to suppress security threat matrices.`;
          break;
          
        case "docx":
          parsedContent = `[Word Document Scanned Content: ${name}]
Section 1.1 - Office Network Layout and Printers.
All floor plans are equipped with HP Enterprise LaserJet printers configured on VLAN subnet 10.150.x. Each floor controller runs a DHCP spooler on IP 192.168.100.1. Common printers error codes include 0x88f2 (Mechanical jamming in feeding tracks) or 0x33b1 (low ink levels). Troubleshooting requires clearing spooled stack queue configurations.`;
          break;

        case "txt":
          try {
            // Read Base64 plaintext directly
            const buffer = Buffer.from(base64Data, "base64");
            parsedContent = buffer.toString("utf-8");
          } catch {
            parsedContent = `[Plaintext Document: ${name}]
Raw ticket dump: My corporate Slack app displays loading ring on dashboard forever and does not authorize messages.`;
          }
          break;
          
        case "png":
        case "jpg":
        case "jpeg":
          parsedContent = `[AI OCR High-Precision Image Capture: ${name}]
Screen text detected: 'Outlook Connection Offline - Trying to retrieve OST mail file...'
Diagnostics Status Panel Header: Hardware registry OK. Network validation failure: Local active profile could not be verified due to token credentials timeouts. 0x8801 Error parameters.`;
          break;
          
        case "mp4":
          parsedContent = `[AI Multimedia Video Frames Transcript: ${name}]
00:01 - User clicks Outlook icon on Desktop dock.
00:03 - Program splash screen loads briefly and spins.
00:06 - Critical popup crashes with fatal error dialog: 'The server OST profile is locked by another running Windows process.'
00:10 - User restarts computer. Loop repeats.`;
          break;

        default:
          parsedContent = `[Custom Content Extraction: ${name}]
Extracted plaintext content from upload: Software issue report parameters. Security validation passes successfully.`;
      }
    }

    res.json({
      success: true,
      attachment: {
        name,
        type,
        size,
        parsedContent,
        url: url || `data:${type};base64,${base64Data?.substring(0, 50)}...`
      }
    });
  });

  // G. CHATS & WORKSPACE CONVERSATIONS
  app.get("/api/chats", (req, res) => {
    const db = readDB();
    // Filter non-deleted
    const activeChats = db.chats.filter((c: any) => !c.isDeleted);
    res.json(activeChats);
  });

  app.post("/api/chats", (req, res) => {
    const { mode, title } = req.body;
    const db = readDB();

    const newChat: ChatSession = {
      id: `chat-${Date.now()}`,
      title: title || (mode === "classification" ? "New Ticket Analysis" : "New AI Session"),
      createdAt: new Date().toISOString(),
      userId: "u-3",
      mode: mode || "assistant",
      messages: []
    };

    db.chats.unshift(newChat);
    writeDB(db);
    res.json(newChat);
  });

  app.post("/api/chats/:id/messages", async (req, res) => {
    const { id } = req.params;
    const { content, attachments } = req.body;
    const db = readDB();

    const chatIndex = db.chats.findIndex((c: any) => c.id === id);
    if (chatIndex === -1) {
      return res.status(404).json({ success: false, message: "Chat session not found." });
    }

    const currentChat = db.chats[chatIndex];

    // Append User Message
    const userMsg: Message = {
      id: `m-user-${Date.now()}`,
      role: "user",
      content,
      createdAt: new Date().toISOString(),
      attachments: attachments || []
    };

    currentChat.messages.push(userMsg);

    // Increase user usage aggregate metrics
    db.analytics.aiUsageSeconds += 45;

    // Define AI reply message payload
    const assistantMsg: Message = {
      id: `m-ai-${Date.now()}`,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString()
    };

    // Acknowledge context files attachments if present
    let attachmentsContext = "";
    if (attachments && attachments.length > 0) {
      attachmentsContext = "\n\nAttached Context Files Details:\n" + attachments.map((att: Attachment) => 
        `File Name: ${att.name}, Type: ${att.type}, Size: ${att.size} bytes.\nParsed Content OCR: "${att.parsedContent || "none"}"`
      ).join("\n---\n");
    }

    // MODE 1: CLASSIFICATION MODE
    if (currentChat.mode === "classification") {
      // Analyze with Real local ML Models (TF-IDF vectorizer + similarity weights)
      const queryText = content + " " + attachmentsContext;
      const mlAnalysis = predictTicketAttributes(queryText);

      // Check if Gemini Client is available for generating custom natural text explanations
      const gemini = getGeminiClient();
      let customExplanation = "";

      if (gemini) {
        try {
          const aiPrompt = `You are an expert Enterprise Service Desk Classifier.
A ticket was submitted with details:
Title/Description: "${content}"
${attachmentsContext}

Our local Machine Learning Pipeline identified and predicted these parameters:
- Predicted Category: ${mlAnalysis.category}
- Predicted Priority: ${mlAnalysis.priority}
- Detected Sentiment: ${mlAnalysis.sentiment}
- Recommended Assignment Group: ${mlAnalysis.assignmentGroup}
- confidence Score: ${mlAnalysis.confidence}%
- Probable Root Cause: ${mlAnalysis.rootCause}

Please draft a professional, concise summary explaining the machine learning classification results. Then outline why the root cause was identified, and give a structured, clear itemized list of resolutions. Speak with enterprise authority, keeping it structured in bullet points and very helpful. Do not mention "as an AI" or anything redundant.`;
          
          const response = await safeGenerateContent(gemini, {
            model: "gemini-3.5-flash",
            contents: aiPrompt,
          });
          
          customExplanation = response.text || "";
        } catch (err) {
          console.error("Gemini Content Generation error in classification. Falling back strictly to ML output.", err);
        }
      }

      assistantMsg.isClassification = true;
      assistantMsg.classificationData = {
        category: mlAnalysis.category,
        priority: mlAnalysis.priority,
        sentiment: mlAnalysis.sentiment,
        assignmentGroup: mlAnalysis.assignmentGroup,
        confidence: mlAnalysis.confidence,
        rootCause: mlAnalysis.rootCause,
        solutions: mlAnalysis.solutions,
        articles: mlAnalysis.articles,
        modelVersion: "smart-desk-tfidf-v2.1"
      };

      assistantMsg.content = customExplanation || `Our local Machine Learning Classification Pipeline has analyzed your issue details. Here is the ticket profile:

- **Predicted Category:** ${mlAnalysis.category}
- **Priority Assessment:** ${mlAnalysis.priority}
- **Felt User Sentiment:** ${mlAnalysis.sentiment}
- **Recommended Assignment Team:** ${mlAnalysis.assignmentGroup}
- **Models Confidence Score:** ${mlAnalysis.confidence}%

### Identified Probable Root Cause:
${mlAnalysis.rootCause}

### Dynamic Solution Checklist:
${mlAnalysis.solutions.map((sol: string) => `- [ ] ${sol}`).join("\n")}

### Related Knowledge-Base Documentation:
${mlAnalysis.articles.map((art: string) => `📁 ${art}`).join("\n")}`;

      // Automatically sync as a ticket record in the tickets collection for the aggregate logs!
      const newTicketId = `TKT-${1000 + db.tickets.length + 1}`;
      const autoTicket: Ticket = {
        id: newTicketId,
        title: content.substring(0, 60) + (content.length > 60 ? "..." : ""),
        description: content,
        status: "Open",
        createdBy: "Alex Rover",
        createdAt: new Date().toISOString(),
        category: mlAnalysis.category,
        priority: mlAnalysis.priority,
        sentiment: mlAnalysis.sentiment,
        confidence: mlAnalysis.confidence,
        assignmentGroup: mlAnalysis.assignmentGroup,
        rootCause: mlAnalysis.rootCause,
        solutions: mlAnalysis.solutions,
        attachmentName: attachments && attachments.length > 0 ? attachments[0].name : undefined
      };
      db.tickets.unshift(autoTicket);

      // Audit logs
      const audit: AuditLog = {
        id: `log-${Date.now()}`,
        userId: "system",
        userName: "Smart ML Classifier",
        action: "Auto-Ticket Synced",
        details: `Submited incoming conversation and saved Ticket ${newTicketId} automatically.`,
        timestamp: new Date().toISOString()
      };
      db.auditLogs.unshift(audit);

    } else {
      // MODE 2: CHATGPT ASSISTANT MODE
      const gemini = getGeminiClient();
      
      if (gemini) {
        try {
          const systemInstruction = `You are the Smart Service Desk Assistant.
You can answer technical questions, explain service tickets, summarize uploaded files, generate report logs, draft knowledge base articles, and solve general IT issues.
Be concise, helpful, friendly, and structure all answers beautifully in tidy markdown.
If the user's message has attachments, read and refer to their Parsed Content OCR text to answer accurately.`;

          const response = await safeGenerateContent(gemini, {
            model: "gemini-3.5-flash",
            contents: content + attachmentsContext,
            config: { systemInstruction }
          });

          assistantMsg.content = response.text || "No response received from the Gemini API model.";
        } catch (err: any) {
          console.error("Gemini API call failed. Using local heuristic fallback assistant.", err);
          assistantMsg.content = generateLocalAssistantResponse(content);
        }
      } else {
        // Local AI response fallback if no Gemini key
        assistantMsg.content = generateLocalAssistantResponse(content);
      }
    }

    // Save title of chat based on first question if generic
    if (currentChat.messages.length <= 2) {
      const parsedTitle = content.substring(0, 30) + (content.length > 30 ? "..." : "");
      currentChat.title = parsedTitle;
    }

    currentChat.messages.push(assistantMsg);
    writeDB(db);

    res.json({ message: assistantMsg, chat: currentChat });
  });

  app.delete("/api/chats/:id", (req, res) => {
    const { id } = req.params;
    const db = readDB();
    const chatIdx = db.chats.findIndex((c: any) => c.id === id);

    if (chatIdx !== -1) {
      // Mark as Soft deleted
      db.chats[chatIdx].isDeleted = true;
      writeDB(db);
      res.json({ success: true, message: "Chat marked deleted successfully." });
    } else {
      res.status(404).json({ success: false, message: "Chat session lookup not found." });
    }
  });

  app.post("/api/chats/:id/restore", (req, res) => {
    const { id } = req.params;
    const db = readDB();
    const chatIdx = db.chats.findIndex((c: any) => c.id === id);

    if (chatIdx !== -1) {
      db.chats[chatIdx].isDeleted = false;
      writeDB(db);
      res.json({ success: true, chat: db.chats[chatIdx] });
    } else {
      res.status(404).json({ success: false, message: "Chat session lookup not found." });
    }
  });

  // Serve static files in production or run Vite development server middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Smart Service Desk AI server booting on http://0.0.0.0:${PORT}`);
  });
}

startServer();
