// Custom Machine Learning Pipeline for ticket classification, priority, sentiment and recommendations in pure TypeScript

export interface TrainingInstance {
  id: string;
  text: string;
  category: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  sentiment: 'Satisfied / Positive' | 'Neutral / Professional' | 'Frustrated / Irritated';
  assignmentGroup: string;
  rootCause: string;
  solutions: string[];
  articles: string[];
}

// 1. Labeled Service Desk Dataset for Centroid Training and Recommendation
export const TRAINING_DATA: TrainingInstance[] = [
  {
    id: "hist-01",
    text: "My Outlook email application keeps crashing constantly since the last Windows 11 system patch update. I cannot send or receive emails and cannot load calendar.",
    category: "Software Issue",
    priority: "Medium",
    sentiment: "Frustrated / Irritated",
    assignmentGroup: "End User Support",
    rootCause: "Corrupted Outlook OST local data cache file or conflict with latest KB Windows update patch.",
    solutions: [
      "Launch Outlook in Safe Mode (outlook.exe /safe).",
      "Recreate the offline Outlook Data File (.ost file) by deleting references under Local AppData.",
      "Run Office Quick Repair via Control panel."
    ],
    articles: ["KB-1049: Troubleshoot Outlook OST Cache Issues", "KB-3302: Reset Office App Mail Profiles"]
  },
  {
    id: "hist-02",
    text: "The internet connection on office third floor is extremely slow and disconnects every few minutes. My VPN drops and cannot access database.",
    category: "Network & Access",
    priority: "High",
    sentiment: "Frustrated / Irritated",
    assignmentGroup: "Network Operations",
    rootCause: "Overloaded wireless access point (AP-3F-02) causing packet drops, or localized DNS lookup timeouts on network switches.",
    solutions: [
      "Flush local host DNS cache using ipconfig /flushdns.",
      "Renew DHCP lease and connect to alternative wireless access point or use ethernet dock.",
      "WAP controller reboot by Network Infrastructure team."
    ],
    articles: ["KB-2211: Office Wi-Fi Access Points Reference", "KB-7940: Flushing DNS and Resolving VPN Disconnects"]
  },
  {
    id: "hist-03",
    text: "Forgot my login password to Jira and cannot access active sprints. Need my accounts credentials reset, screen shows login lock.",
    category: "Identity & Accounts",
    priority: "Low",
    sentiment: "Neutral / Professional",
    assignmentGroup: "Access Management Team",
    rootCause: "Exceeded maximum failed password entry attempts leading to active directory account lock.",
    solutions: [
      "Perform a verified Active Directory (AD) unlock for the employee.",
      "Trigger identity verification prompt via OKTA or SMS 2FA to reset credentials.",
      "Submit fresh system registration log once unlocked."
    ],
    articles: ["KB-9910: Active Directory & okta Self Service Password Resets"]
  },
  {
    id: "hist-04",
    text: "CRITICAL: The production database server is completely offline and returning HTTP 500 server errors to all clients. Crucial finance dashboard is down and customer payment portal is broken, database connections timing out.",
    category: "Infrastructure Server",
    priority: "Critical",
    sentiment: "Frustrated / Irritated",
    assignmentGroup: "DevOps & SRE Group",
    rootCause: "Primary logical volume on production server ran out of disk partition storage space (100% full due to heavy system runtime logs and audit entries).",
    solutions: [
      "Scale up database instance disk allocation instantly.",
      "Truncate non-essential test log database tables and clear old files from server mount /var/log.",
      "Failover database cluster to standby read/write replica node."
    ],
    articles: ["KB-8820: Incident SLA Protocols for Core Server Outages", "KB-1104: Production Database Health Check-ups"]
  },
  {
    id: "hist-05",
    text: "Need to request a new physical laptop, external monitor, and wireless keyboard for our onboarding new marketing hire arriving next Monday.",
    category: "Hardware Request",
    priority: "Low",
    sentiment: "Satisfied / Positive",
    assignmentGroup: "IT Procurement & Hardware",
    rootCause: "Standard hardware workplace supply fulfillment request for incoming headcount setup.",
    solutions: [
      "Prepare standard issue MacBook Pro 16 or ThinkPad depending on role profile.",
      "Create procurement dispatch item for delivery coordinates to HR desk.",
      "Configure operating system and pre-install corporate security agents."
    ],
    articles: ["KB-4552: IT Equipment Specifications and Standard Request Forms"]
  },
  {
    id: "hist-06",
    text: "Security Alert: Received suspicious phishing email pretending to be the CEO asking to purchase iTunes gift cards immediately or verify wire transfer.",
    category: "Security Incident",
    priority: "High",
    sentiment: "Neutral / Professional",
    assignmentGroup: "SecOps Security Team",
    rootCause: "External spoofed spoof email domain passing through corporate spam filtering system.",
    solutions: [
      "Quarantine the malicious sender email domain on the corporate firewall and Google Workspace admins.",
      "Perform organization-wide email scan to pull matching matching messages.",
      "Send alert notification to security awareness roster."
    ],
    articles: ["KB-1212: Reporting Phishing and Social Engineering Scams"]
  },
  {
    id: "hist-07",
    text: "Slack messaging application is not launching on macOS. Crashing on startup with spinning wheel, tried restarting computer but same error.",
    category: "Software Issue",
    priority: "Medium",
    sentiment: "Neutral / Professional",
    assignmentGroup: "End User Support",
    rootCause: "Corrupted Electron app dynamic cache data directories inside macOS ~/Library/Application Support directory.",
    solutions: [
      "Clear macOS user library application directories for Slack (rm -rf ~/Library/Containers/com.tinyspeck.slackmacgap).",
      "Uninstall and redownload clean installation package of Slack for Apple Silicon/Intel.",
      "Check internet routing firewall limits."
    ],
    articles: ["KB-4310: Resetting App Caches on macOS", "KB-8002: Slack Troubleshooting and Connection Guides"]
  },
  {
    id: "hist-08",
    text: "I am unable to connect to the global VPN server from my home Wi-Fi and keep getting client connection timed out. Need access to internal tools today to work.",
    category: "Network & Access",
    priority: "High",
    sentiment: "Frustrated / Irritated",
    assignmentGroup: "Network Operations",
    rootCause: "Stale VPN client configuration session, mismatching routing tables, or home ISP block on standard UDP tunnels.",
    solutions: [
      "Instruct client to toggle protocol in VPN settings from UDP to TCP (OpenVPN/Cisco).",
      "Re-import current corporate ovpn configuration profile.",
      "Confirm employee IP is not blacklisted in internal firewall registries."
    ],
    articles: ["KB-7711: VPN Setup and Routing for Remote Employees"]
  },
  {
    id: "hist-09",
    text: "The main printer in the HR office is showing error code 0x88f2 and jammed. We cannot print the contracts needed for signing.",
    category: "Hardware Request",
    priority: "Medium",
    sentiment: "Neutral / Professional",
    assignmentGroup: "IT Procurement & Hardware",
    rootCause: "Physical mechanical paper feed sensor blockage inside printer feeder rollers.",
    solutions: [
      "Inspect the feeding system to clear double-fed sheet fragments.",
      "Power cycle the printer device and clear pending print server queue spooler log.",
      "Replace developer imaging drum module."
    ],
    articles: ["KB-3444: Office Printers Troubleshooting and Admin Panel Logins"]
  },
  {
    id: "hist-10",
    text: "Can someone configure my SSO credentials for GitHub company organization so I can accept the invite and push code?",
    category: "Identity & Accounts",
    priority: "Low",
    sentiment: "Satisfied / Positive",
    assignmentGroup: "Access Management Team",
    rootCause: "Missing user assignment to the GitHub Enterprise application roster inside the identity provider management system.",
    solutions: [
      "Provision user email inside the GitHub integration tab under OKTA administration.",
      "Trigger automated invite confirmation email to user.",
      "Assign user to the correct developer repository organization groups."
    ],
    articles: ["KB-8811: Requesting and Granting Developer Tool Licenses and SSO Access"]
  }
];

// 2. Simple NLP Helper Functions
const STOPWORDS = new Set([
  'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours', 'the', 'is', 'are', 'was', 'were',
  'a', 'an', 'and', 'but', 'if', 'or', 'because', 'as', 'until', 'while', 'of', 'at', 'by', 'for', 'with', 'about',
  'against', 'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down',
  'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once', 'here', 'there', 'when', 'where',
  'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not',
  'only', 'own', 'same', 'so', 'than', 'too', 'very', 'can', 'will', 'just', 'should', 'now', 'this', 'that', 'keeps'
]);

export function tokenizeAndPreprocess(text: string): string[] {
  if (!text) return [];
  // Lowercase, strip punctuation and numbers, tokenize by white space
  const cleanStr = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const tokens = cleanStr.split(/\s+/).filter(token => token.length > 2 && !STOPWORDS.has(token));
  return tokens;
}

// 3. TF-IDF vectorizer built from scratch
export interface Vector {
  [word: string]: number;
}

export class TfIdfEngine {
  private docFrequencies: { [word: string]: number } = {};
  private numDocs = 0;
  private vocabulary: Set<string> = new Set();
  private docTermsList: string[][] = [];

  constructor(instances: TrainingInstance[]) {
    this.numDocs = instances.length;
    instances.forEach(doc => {
      const tokens = tokenizeAndPreprocess(doc.text);
      this.docTermsList.push(tokens);
      
      const uniqueInDoc = new Set(tokens);
      uniqueInDoc.forEach(word => {
        this.docFrequencies[word] = (this.docFrequencies[word] || 0) + 1;
        this.vocabulary.add(word);
      });
    });
  }

  // Generate vector representation for a text
  public vectorize(text: string): Vector {
    const tokens = tokenizeAndPreprocess(text);
    const tf: { [word: string]: number } = {};
    
    // Compute Term Frequencies
    tokens.forEach(word => {
      tf[word] = (tf[word] || 0) + 1;
    });

    // Compute TF-IDF vector
    const vector: Vector = {};
    Object.keys(tf).forEach(word => {
      if (this.vocabulary.has(word)) {
        // Log-frequency TF * IDF
        const idf = Math.log((this.numDocs + 1) / (this.docFrequencies[word] || 1)) + 1;
        vector[word] = tf[word] * idf;
      } else {
        // New word not in vocabulary, has small default weight if similar features are encountered
        vector[word] = tf[word] * 0.1;
      }
    });

    return vector;
  }
}

// 4. Vector math: Cosine Similarity
export function calculateCosineSimilarity(vecA: Vector, vecB: Vector): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  // Union of terms
  const terms = new Set([...Object.keys(vecA), ...Object.keys(vecB)]);

  terms.forEach(term => {
    const valA = vecA[term] || 0;
    const valB = vecB[term] || 0;
    dotProduct += valA * valB;
    normA += valA * valA;
    normB += valB * valB;
  });

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Initialize Global Engine
const tfIdfEngine = new TfIdfEngine(TRAINING_DATA);
const preVectorizedDocs = TRAINING_DATA.map(doc => ({
  instance: doc,
  vector: tfIdfEngine.vectorize(doc.text)
}));

// Lexicon for sentiment scoring
const POSITIVE_LEXICON = new Set(['great', 'excellent', 'happy', 'solved', 'thanks', 'thank', 'perfect', 'working', 'good', 'onboarding', 'new', 'welcome', 'onboard']);
const NEGATIVE_LEXICON = new Set(['crash', 'crashing', 'crashed', 'broken', 'error', 'fails', 'failing', 'slow', 'disconnects', 'drops', 'timed', 'locking', 'locked', 'suspicious', 'phishing', 'jammed', 'bad', 'down', 'offline', 'critical', 'panic', 'unable', 'cant', 'cannot', 'frustrated', 'annoyed', 'stuck', 'issue', 'useless', 'disaster', 'nightmare']);

export interface RealMLResult {
  category: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  sentiment: 'Satisfied / Positive' | 'Neutral / Professional' | 'Frustrated / Irritated';
  assignmentGroup: string;
  confidence: number;
  rootCause: string;
  solutions: string[];
  articles: string[];
  similarTickets: { id: string; title: string; category: string; similarity: number }[];
}

// 5. ML Predictor Pipeline
export function predictTicketAttributes(ticketText: string): RealMLResult {
  const queryVector = tfIdfEngine.vectorize(ticketText);
  
  // A. Classification & Similar Tickets via Cosine Similarity
  let maxSimilarity = 0;
  let matchedInstance = TRAINING_DATA[0];
  const similarities: { id: string; title: string; category: string; similarity: number }[] = [];

  preVectorizedDocs.forEach(doc => {
    const sim = calculateCosineSimilarity(queryVector, doc.vector);
    
    // Create excerpt of text as title
    const docTitle = doc.instance.text.length > 50 
      ? doc.instance.text.substring(0, 50) + "..." 
      : doc.instance.text;

    similarities.push({
      id: doc.instance.id,
      title: docTitle,
      category: doc.instance.category,
      similarity: Number(sim.toFixed(4))
    });

    if (sim > maxSimilarity) {
      maxSimilarity = sim;
      matchedInstance = doc.instance;
    }
  });

  // Sort similarity scores for recommendations
  const recommendedTickets = similarities
    .filter(item => item.similarity > 0.05)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3);

  // Fallback default category based on raw keyword counts if similarity is extremely low
  let predictedCategory = matchedInstance.category;
  let confidence = Math.min(99, Math.round((maxSimilarity + 0.1) * 100));
  if (maxSimilarity < 0.1) {
    confidence = 45; // lower confidence for novel queries
    const textLower = ticketText.toLowerCase();
    if (textLower.includes('password') || textLower.includes('login') || textLower.includes('sso') || textLower.includes('account') || textLower.includes('access')) {
      predictedCategory = "Identity & Accounts";
    } else if (textLower.includes('network') || textLower.includes('vpn') || textLower.includes('wifi') || textLower.includes('dns') || textLower.includes('ip')) {
      predictedCategory = "Network & Access";
    } else if (textLower.includes('server') || textLower.includes('database') || textLower.includes('aws') || textLower.includes('gcp') || textLower.includes('offline')) {
      predictedCategory = "Infrastructure Server";
    } else if (textLower.includes('suspicious') || textLower.includes('phishing') || textLower.includes('spam') || textLower.includes('security') || textLower.includes('virus')) {
      predictedCategory = "Security Incident";
    } else if (textLower.includes('laptop') || textLower.includes('monitor') || textLower.includes('keyboard') || textLower.includes('printer') || textLower.includes('hardware')) {
      predictedCategory = "Hardware Request";
    } else {
      predictedCategory = "Software Issue";
    }
  }

  // B. Sentiment Analysis via polarity lexicon + text cues
  const tokens = tokenizeAndPreprocess(ticketText);
  let posCount = 0;
  let negCount = 0;

  tokens.forEach(t => {
    if (POSITIVE_LEXICON.has(t)) posCount++;
    if (NEGATIVE_LEXICON.has(t)) negCount++;
  });

  let sentiment: 'Satisfied / Positive' | 'Neutral / Professional' | 'Frustrated / Irritated' = "Neutral / Professional";
  if (negCount > posCount) {
    sentiment = "Frustrated / Irritated";
  } else if (posCount > negCount + 1) {
    sentiment = "Satisfied / Positive";
  }

  // C. Priority Classification via urgency indices and keyword vectors
  let priority: 'Low' | 'Medium' | 'High' | 'Critical' = "Medium";
  const textLower = ticketText.toLowerCase();

  const isCritical = textLower.includes('outage') || textLower.includes('production down') || textLower.includes('completely offline') || textLower.includes('broken for everyone') || textLower.includes('security breach') || textLower.includes('data loss') || textLower.includes('disaster');
  const isHigh = textLower.includes('crashing') || textLower.includes('cannot access') || textLower.includes('cannot work') || textLower.includes('urgent') || textLower.includes('severe') || textLower.includes('blocked');
  const isLow = textLower.includes('request') || textLower.includes('onboarding') || textLower.includes('help') || textLower.includes('how do i') || textLower.includes('install');

  if (isCritical) {
    priority = "Critical";
  } else if (isHigh) {
    priority = "High";
  } else if (isLow) {
    priority = "Low";
  }

  // Dynamic Assignment Group mapping based on category
  const dynamicGroups: { [cat: string]: string } = {
    "Software Issue": "End User Support",
    "Network & Access": "Network Operations",
    "Identity & Accounts": "Access Management Team",
    "Infrastructure Server": "DevOps & SRE Group",
    "Hardware Request": "IT Procurement & Hardware",
    "Security Incident": "SecOps Security Team"
  };

  const assignmentGroup = dynamicGroups[predictedCategory] || "IT Service Desk Tier 1";

  // Dynamic root causes mapping corresponding to target labels
  const rootCauses: { [cat: string]: string } = {
    "Software Issue": "Local configuration conflict, operating system incompatibility, or corrupt user data files.",
    "Network & Access": "DNS service resolution failure, active directory routing blocks, or intermittent signal noise.",
    "Identity & Accounts": "Active account state lock caused by multi-session failures or outdated single sign-on parameters.",
    "Infrastructure Server": "System load spikes, CPU starvation, or secondary logical storage mount depletion.",
    "Hardware Request": "Missing hardware inventory, request queue authorization delays, or physical device damage.",
    "Security Incident": "Incoming malicious domain spam masquerading relative emails, threatening network protection."
  };

  const rootCause = maxSimilarity > 0.1 ? matchedInstance.rootCause : (rootCauses[predictedCategory] || "Undetermined system abnormality.");

  const solutions = maxSimilarity > 0.1 ? matchedInstance.solutions : [
    `Attempt full terminal restart of relative ${predictedCategory} applications.`,
    "Refer to corresponding corporate knowledge-base documentation catalogs.",
    "Verify details with IT Desk on-call staff if issue persists."
  ];

  const articles = maxSimilarity > 0.1 ? matchedInstance.articles : [
    `KB-3301: Resetting standard application settings for ${predictedCategory}`,
    `KB-1210: General troubleshooting protocols for Corporate desks`
  ];

  return {
    category: predictedCategory,
    priority,
    sentiment,
    assignmentGroup,
    confidence,
    rootCause,
    solutions,
    articles,
    similarTickets: recommendedTickets
  };
}

export function generateLocalAssistantResponse(messageText: string): string {
  const query = messageText.toLowerCase();

  // 1. Core Welcome & Greeting
  if (query.match(/\b(hello|hi|hey|greetings|good morning|good afternoon)\b/)) {
    return `Hello! I am your local **Smart Service Desk AI**. 

I am here to assist you with all enterprise IT operations, service management protocols, and system diagnostics. Here is what I can do for you right now:

* **Categorize Issues:** Analyze incoming service faults, suggest priorities, and route them to matching LDAP targets.
* **Troubleshoot Services:** Give resolution instructions for software crashes, VPN timeouts, password resets, or database alerts.
* **Draft Documentation:** Compose copy-ready Corporate Knowledge Base (KB) articles and service audit logs.
* **Scan Attachments:** Parse CSV lists, PDF onboarding forms, or support screenshots.

How can I support your workspace operations today?`;
  }

  // 2. Outlook / Email issues
  if (query.includes("outlook") || query.includes("email") || query.includes("mail") || query.includes("calendar")) {
    return `### ✉️ Outlook Email Infrastructure Diagnosis

It appears you are experiencing stability issues with your offline Microsoft Outlook profile or cache records. 

Based on active support centroids, here is the recommended resolution path:

1. **Re-initialize in Safe Mode:**
   * Press \`Win + R\`, type \`outlook.exe /safe\`, and press Enter.
   * If Outlook launches successfully, the culprit is likely a corrupted third-party COM Add-In.
2. **Recreate Outlook OST Data Cache:**
   * Navigate to \`C:\\Users\\%username%\\AppData\\Local\\Microsoft\\Outlook\`.
   * Close Outlook entirely, locate files with the \`.ost\` extension, and rename or move them.
   * Relaunch Outlook to automatically provision a fresh, synchronized OST index from Exchange Server.
3. **Office Application Repair:**
   * Open the OS **Control Panel** > **Apps & Features**.
   * Locate **Microsoft 365 Enterprise**, click **Modify**, and select **Quick Repair**.

*Suggested Reading: **KB-1049: Troubleshoot Outlook OST Cache Issues***

Would you like me to log a formal incident record for this in the workspace tracker?`;
  }

  // 3. Network, Internet, speed, Wi-Fi, VPN
  if (query.includes("vpn") || query.includes("wifi") || query.includes("wi-fi") || query.includes("internet") || query.includes("network") || query.includes("slow")) {
    return `### 🌐 Network Connectivity & Gateways Analysis

Analyzing local and remote routing profiles. For remote tunnel drops and speed depletion, follow these automated steps:

* **Reset local DNS configurations:**
  * Open Terminal/Command Prompt as administrator.
  * Execute:
    \`\`\`bash
    ipconfig /flushdns
    ipconfig /registerdns
    ipconfig /release
    ipconfig /renew
    \`\`\`
* **VPN Tunnel Optimization:**
  * Open your VPN Client (e.g., AnyConnect / OpenVPN).
  * Change protocol settings from **UDP** (prone to packet drops on noisy connections) to **TCP/TLS** (highly secure, structured delivery).
  * Select the nearest geographic gateway node rather than automatic global clustering.
* **Wireless Access Points (WAP):**
  * If on campus, WAP saturation can occur near conference zones. Please connect via ethernet dock or switch to the alternative corporate channel.

*Suggested Reading: **KB-7940: Flushing DNS and Resolving VPN Disconnects***

Let me know if your remote connection latency stabilizes!`;
  }

  // 4. Password, login, Reset, SSO, accounts
  if (query.includes("password") || query.includes("login") || query.includes("sso") || query.includes("account") || query.includes("reset") || query.includes("unlock")) {
    return `### 🔑 Identity Access & SSO Unlock Protocols

If your corporate account is blocked or credentials need updating, our identity provider integration (OKTA / Active Directory) suggests the following procedures:

1. **Verification of Directory Lock status:**
   * Lockouts typically trigger automatically after **5 failed attempts** to protect security parameters.
   * If authorized, you can initiate self-service unlocking via your enrolled Authenticator device.
2. **Active Directory Password Synchronization:**
   * Standard network passwords require update intervals of 90 days.
   * Once updated, ensure you connect to the corporate network or VPN to synchronize local Mac/Keychain or Windows Credential Manager parameters.
3. **OAuth & SAML Tokens:**
   * Clear browser cookie caches or use an Incognito tab if SSO redirects loops indefinitely.

*Suggested Reading: **KB-9910: Active Directory & Okta Self Service Password Resets***

I can trigger a secure, system-level resetting request if you provide your supervisor's verification handle.`;
  }

  // 5. Database, Server, Cloud, AWS, SRE
  if (query.includes("database") || query.includes("db") || query.includes("server") || query.includes("offline") || query.includes("down") || query.includes("critical")) {
    return `### 🚨 Infrastructure Server & Host Outage Alert

This query triggers high-severity server outage protocols. Based on typical host failure indicators (e.g. database connections timing out):

* **Disk Space & Resource Check:**
  * Run \`df -h\` or check CloudWatch panels. Production nodes frequently crash when log files fill storage volume parameters (100% capacity).
* **Connection Pool Exhaustion:**
  * Verify maximum client connection settings on PostgreSQL/MySQL configurations. Check if old queries are blocking active transactions.
* **Standby Failover:**
  * If the primary logical host is unresponsive, trigger read-replica failovers using automated SRE playbooks.

*Suggested Reading: **KB-8820: Incident SLA Protocols for Core Server Outages***

Would you like me to flag this instantly to our secondary pager rotation schedules?`;
  }

  // 6. Hardware, laptops, monitors, mouse, keyboard
  if (query.includes("laptop") || query.includes("monitor") || query.includes("keyboard") || query.includes("printer") || query.includes("hardware") || query.includes("equipment")) {
    return `### 💻 Hardware & Equipment Procurement Portal

For new equipment allocation, resource replacements, or device repair setups:

* **Onboarding Deliveries:**
  * Full onboarding packages contain a standard MacBook Pro M3 or Lenovo ThinkPad T14, accompanied by Dual 27" Dell Displays and ergonomic peripherals.
  * Requests require 5 business days lead-time for system imaging and MDM enrollment.
* **Printer Faults (0x88f2):**
  * Indicates raw mechanical jam or paper misalignment in feeder tracts. Power-cycle the machine and verify feed rollers are clean.

*Suggested Reading: **KB-4552: IT Equipment Specifications and Standard Request Forms***

Please let me know if you would like me to file an authorization docket under Procurement!`;
  }

  // 7. Security, Phishing, Suspicious, virus
  if (query.includes("phishing") || query.includes("spam") || query.includes("security") || query.includes("virus") || query.includes("suspicious")) {
    return `### 🛡️ Security Incident & Threat Prevention Response

Your query indicates a potential suspicious electronic threat pass. **Immediate preventative action is suggested:**

1. **Email Isolation:**
   * **Do not** click links, unlock attachments, or forward suspicious CE-level financial requests.
2. **Quarantine Action:**
   * Use the **'Report Phishing'** banner inside your Outlook header instantly.
   * This transmits headers, spoofed routing blocks, and raw mail code directly to SecOps analysts.
3. **Password Security:**
   * If any credentials were submitted on standard web forms, reset your corporate accounts password immediately.

*Suggested Reading: **KB-1212: Reporting Phishing and Social Engineering Scams***

Our SecOps team has been notified of similar ingress trends this morning.`;
  }

  // 8. Custom Fallback for general questions - structured nicely
  const ticketAnalysis = predictTicketAttributes(messageText);
  return `### ⚡ Smart Desk AI Companion Analysis

I have scanned your inquiry text: *"${messageText}"* and simulated a resolution route.

Our local model predicts the matching ticket parameters:
* **Identified Category:** ${ticketAnalysis.category}
* **Likely Urgency:** ${ticketAnalysis.priority}
* **User Tone Evaluation:** ${ticketAnalysis.sentiment}
* **Routing Assignment Team:** ${ticketAnalysis.assignmentGroup}

---

#### 🛠️ Recommended Action Trace:
${ticketAnalysis.solutions.map((sol, index) => `${index + 1}. **${sol}**`).join("\n")}

#### 📁 Reference Knowledge Bases:
${ticketAnalysis.articles.map(art => `* ${art}`).join("\n")}

*Please configure your **Google Gemini API Key** inside your project secrets panel to transition from the offline classification engine to full generative deep reasoning!*`;
}
