const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, LevelFormat, HeadingLevel, BorderStyle, WidthType,
  ShadingType, PageBreak, TableOfContents, PageNumber, Header, Footer,
} = require("docx");

// ───────────────────────── Project facts ─────────────────────────
const TITLE = "IntelliDoc – AI-Powered Document Intelligence System";
const STUDENT = "Ritesh Patil";
const ENROLL = "0828CA241069";
const DEGREE = "Master of Computer Applications";
const GUIDE = "Er. Mrs. V. B. Hardas";
const DEPT = "Department of Computer Applications";
const INSTITUTE = "Patel Group of Institutions, Indore – 452020";
const UNIVERSITY = "Rajiv Gandhi Proudyogiki Vishwavidyalaya, Bhopal (M.P.)";
const SESSION = "Session 2025–2026";

const FONT = "Times New Roman";

// ───────────────────────── Helpers ─────────────────────────
const run = (text, o = {}) => new TextRun({ text, font: FONT, ...o });

// Body paragraph: justified, 1.5 line spacing
function P(text, o = {}) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 360, after: 120 },
    children: Array.isArray(text) ? text : [run(text, { size: 24 })],
    ...o,
  });
}

// Centered line
function C(text, o = {}) {
  const { runOpts = {}, ...pOpts } = o;
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 120 },
    children: [run(text, { size: 24, ...runOpts })],
    ...pOpts,
  });
}

function blank(n = 1) {
  return Array.from({ length: n }, () => new Paragraph({ children: [run("", {})] }));
}

// Chapter heading (Heading 1 → appears in TOC)
function chapter(num, title) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    spacing: { after: 240 },
    children: [run(`Chapter ${num}: ${title}`, { bold: true, size: 32 })],
  });
}

// Section heading (Heading 2 → appears in TOC)
function section(num, title) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 200, after: 100 },
    children: [run(`${num} ${title}`, { bold: true, size: 28 })],
  });
}

// Bullet / numbered list items
function bullet(text) {
  return new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    spacing: { line: 360, after: 60 },
    children: [run(text, { size: 24 })],
  });
}
function num(text) {
  return new Paragraph({
    numbering: { reference: "nums", level: 0 },
    spacing: { line: 360, after: 60 },
    children: [run(text, { size: 24 })],
  });
}

// Simple bordered table
const B = { style: BorderStyle.SINGLE, size: 4, color: "555555" };
const BORDERS = { top: B, bottom: B, left: B, right: B, insideHorizontal: B, insideVertical: B };
function cell(text, w, opts = {}) {
  return new TableCell({
    width: { size: w, type: WidthType.DXA },
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    shading: opts.head ? { fill: "D9E2F3", type: ShadingType.CLEAR } : undefined,
    children: [new Paragraph({
      alignment: opts.center ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: [run(text, { size: 22, bold: !!opts.head })],
    })],
  });
}
function makeTable(widths, rows) {
  const total = widths.reduce((a, b) => a + b, 0);
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    borders: BORDERS,
    rows: rows.map((cells, ri) =>
      new TableRow({
        children: cells.map((c, ci) => cell(c, widths[ci], { head: ri === 0, center: ri === 0 })),
      })
    ),
  });
}

const pageBreak = () => new Paragraph({ children: [new PageBreak()] });
const dottedLine = "________________________________";

// ───────────────────────── FRONT MATTER ─────────────────────────

// Cover page
const cover = [
  ...blank(1),
  C(TITLE, { runOpts: { bold: true, size: 40 } }),
  ...blank(1),
  C("A Major Project Report", { runOpts: { size: 30 } }),
  C("submitted in partial fulfillment of the requirements for the award", { runOpts: { size: 26 } }),
  C("of the degree of", { runOpts: { size: 26 } }),
  C(DEGREE, { runOpts: { bold: true, size: 30 } }),
  ...blank(1),
  C("by", { runOpts: { size: 26 } }),
  C(STUDENT, { runOpts: { bold: true, size: 28 } }),
  C(ENROLL, { runOpts: { bold: true, size: 26 } }),
  ...blank(1),
  C("under the guidance of", { runOpts: { size: 26 } }),
  C(GUIDE, { runOpts: { bold: true, size: 28 } }),
  ...blank(2),
  C(DEPT, { runOpts: { bold: true, size: 26 } }),
  C(INSTITUTE, { runOpts: { bold: true, size: 26 } }),
  C(UNIVERSITY, { runOpts: { size: 24 } }),
  ...blank(1),
  C(SESSION, { runOpts: { bold: true, size: 26 } }),
  pageBreak(),
];

// Approval sheet
const approval = [
  C("Report Approval", { runOpts: { bold: true, size: 36, underline: {} } }),
  ...blank(1),
  P(`This Major Project Report entitled “${TITLE}” by ${STUDENT} (Enrollment No. ${ENROLL}) is hereby approved as a creditable study of a computer-application subject carried out and presented in a manner satisfactory to warrant its acceptance as a prerequisite for the degree of ${DEGREE} for which it has been submitted.`),
  P("It is to be understood that by this approval the undersigned do not necessarily endorse or approve any statement made, opinion expressed or conclusion drawn therein; they approve the project report only for the purpose for which it has been submitted."),
  ...blank(2),
  P([run("Examiner(s)", { size: 24, bold: true })]),
  ...blank(1),
  P([run("Name(s) ……………………………………", { size: 24 })]),
  P([run("Signature(s) ………………………………", { size: 24 })]),
  ...blank(2),
  P([run("Date: ……………………", { size: 24 })]),
  pageBreak(),
];

// Declaration
const declaration = [
  C("Declaration", { runOpts: { bold: true, size: 36, underline: {} } }),
  ...blank(1),
  P(`I hereby declare that the project entitled “${TITLE}”, submitted in partial fulfillment for the award of the degree of ${DEGREE} in the ${DEPT}, completed under the supervision of ${GUIDE}, Patel Group of Institutions, Indore (M.P.), is an authentic record of my own work.`),
  P("Further, I declare that the content of this project work, in full or in part, has neither been taken from any other source without proper citation, nor been submitted to any other institute or university for the award of any degree or diploma."),
  ...blank(3),
  P([run("Signature: ……………………………………", { size: 24 })]),
  P([run(`Name: ${STUDENT}`, { size: 24 })]),
  P([run(`Enrollment No.: ${ENROLL}`, { size: 24 })]),
  P([run("Date: ……………………", { size: 24 })]),
  pageBreak(),
];

// Certificate
const certificate = [
  C("Certificate", { runOpts: { bold: true, size: 36, underline: {} } }),
  ...blank(1),
  P(`I, ${GUIDE}, certify that the project entitled “${TITLE}”, submitted in partial fulfillment for the award of the degree of ${DEGREE} by ${STUDENT} (Enrollment No. ${ENROLL}), is the record of the work carried out by him under my guidance. The work embodied in this report is original and has been completed satisfactorily as per the requirements of the ${UNIVERSITY}.`),
  ...blank(3),
  P([run(dottedLine, { size: 24 })]),
  P([run(GUIDE, { size: 24, bold: true })]),
  P([run("Project Guide", { size: 24 })]),
  P([run(DEPT, { size: 24 })]),
  P([run("Patel Group of Institutions, Indore", { size: 24 })]),
  ...blank(3),
  P([run(dottedLine, { size: 24 })]),
  P([run("Head of the Department", { size: 24, bold: true })]),
  P([run(DEPT, { size: 24 })]),
  P([run("Patel Group of Institutions, Indore", { size: 24 })]),
  pageBreak(),
];

// Acknowledgement
const acknowledgement = [
  C("ACKNOWLEDGEMENT", { runOpts: { bold: true, size: 32 } }),
  ...blank(1),
  P(`I take this opportunity to express my cordial gratitude to my guide ${GUIDE}, ${DEPT}, Patel Group of Institutions, Indore (M.P.), for her valuable guidance and inspiration throughout the project work. I am thankful for her innovative ideas and constant encouragement, which led to the successful completion of this work.`),
  P("I would also like to thank the Director and the Head of the Department for providing the infrastructure and a supportive academic environment that made this project possible."),
  P("I express my sincere thanks to all the faculty members and staff of the Department of Computer Applications for their cooperation in furnishing the relevant information needed to complete this project well in time."),
  P("Lastly, but not the least, I must express my heartfelt thanks to my parents, family members and friends, who gave me the moral support without which it would have been impossible to complete this project work. With this note, I thank everyone for their support."),
  ...blank(3),
  new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(STUDENT, { size: 24, bold: true })] }),
  new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(ENROLL, { size: 24 })] }),
  pageBreak(),
];

// Abstract
const abstract = [
  C("Abstract", { runOpts: { bold: true, size: 36, underline: {} } }),
  ...blank(1),
  P("IntelliDoc is an AI-powered document-intelligence web application that allows users to upload documents (PDF, image or text) and automatically extract meaningful information from them. The system combines Optical Character Recognition (OCR) and Natural Language Processing (NLP) to provide six core tools: text extraction, summarization, keyword extraction, document classification, sentiment analysis and an interactive question-answering (Q&A) facility."),
  P("The application follows a layered architecture. A Django web tier handles user registration and authentication, file uploads, persistence and the rendered user interface, while a separate FastAPI service exposes the heavier NLP/OCR operations as REST endpoints. The processing engine uses pytesseract for OCR, spaCy for tokenisation and named-entity recognition, and Hugging Face Transformers for summarization and question answering, with lightweight fallbacks so that the system degrades gracefully when optional models are unavailable."),
  P("The project demonstrates how modern open-source AI libraries can be integrated into a practical, secure and user-friendly web platform that reduces the manual effort of reading, organising and understanding large volumes of documents. Results show that the system extracts and summarises document content reliably and presents the insights through a clean, responsive dashboard."),
  ...blank(1),
  P([run("Keywords: ", { size: 24, bold: true }),
     run("Document Intelligence, OCR, Natural Language Processing, Django, FastAPI, spaCy, Transformers, Text Summarization, Sentiment Analysis, Question Answering.", { size: 24 })]),
  pageBreak(),
];

// Table of Contents
const toc = [
  C("Table of Contents", { runOpts: { bold: true, size: 36, underline: {} } }),
  ...blank(1),
  new Paragraph({
    children: [run("(Open in Microsoft Word and press Ctrl+A then F9 to update page numbers.)", { size: 20, italics: true })],
    spacing: { after: 160 },
  }),
  new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-2" }),
  pageBreak(),
];

// List of Figures
const listFigures = [
  C("List of Figures", { runOpts: { bold: true, size: 36, underline: {} } }),
  ...blank(1),
  makeTable([1400, 7600], [
    ["Figure No.", "Title"],
    ["3.1", "Use-Case Diagram of IntelliDoc"],
    ["3.2", "Data-Flow Diagram (Level 0) – Document Processing"],
    ["4.1", "System Architecture of IntelliDoc"],
    ["4.2", "Entity-Relationship (ER) Diagram"],
    ["4.3", "User-Interface Navigation Flow"],
  ]),
  pageBreak(),
];

// List of Tables
const listTables = [
  C("List of Tables", { runOpts: { bold: true, size: 36, underline: {} } }),
  ...blank(1),
  makeTable([1400, 7600], [
    ["Table No.", "Title"],
    ["3.1", "Hardware and Software Requirements"],
    ["4.1", "Database Schema – Core Entities"],
    ["5.1", "Test Cases and Results"],
  ]),
  pageBreak(),
];

// Abbreviations
const abbreviations = [
  C("Abbreviations", { runOpts: { bold: true, size: 36, underline: {} } }),
  ...blank(1),
  makeTable([2200, 6800], [
    ["Abbreviation", "Full Form"],
    ["AI", "Artificial Intelligence"],
    ["OCR", "Optical Character Recognition"],
    ["NLP", "Natural Language Processing"],
    ["NER", "Named-Entity Recognition"],
    ["API", "Application Programming Interface"],
    ["REST", "Representational State Transfer"],
    ["UI", "User Interface"],
    ["CRUD", "Create, Read, Update, Delete"],
    ["ORM", "Object-Relational Mapping"],
    ["Q&A", "Question and Answer"],
  ]),
  pageBreak(),
];

// ───────────────────────── CHAPTERS ─────────────────────────

const ch1 = [
  chapter(1, "Introduction"),
  P("In the present digital era, individuals and organisations deal with an ever-growing number of documents such as scanned forms, invoices, reports, contracts and notes. Reading these documents manually, extracting the important information and summarising them is time-consuming and error-prone. IntelliDoc is proposed as a solution to this problem: an AI-powered web application that processes documents automatically and presents useful insights to the user."),
  P("IntelliDoc accepts a document from the user, identifies and extracts its textual content using OCR where required, and then applies a set of NLP operations to produce a summary, keywords, a document category, sentiment and answers to user questions. The objective is to convert unstructured documents into structured, searchable and easily understandable information through a simple web interface."),
  section("1.1", "Identity of Client / Organization"),
  P("This project has been developed as an academic Major Project for the Department of Computer Applications, Patel Group of Institutions, Indore. It is conceived as a general-purpose product that can be used by students, professionals, small offices and any organisation that needs to digitise and understand documents. There is no specific external client; the broad user community described above acts as the intended beneficiary."),
  section("1.2", "Description of the Project"),
  P("IntelliDoc is a full-stack web application built primarily with Python. It is organised into two cooperating back-end services and a separate front-end layer:"),
  bullet("A Django service (running on port 8000) that provides the web pages, user registration and login, document upload and storage, and persistence in an SQLite database."),
  bullet("A FastAPI service (running on port 8001) that exposes the NLP/OCR functionality as REST endpoints and provides interactive API documentation."),
  bullet("A front-end layer of HTML templates and static CSS/JavaScript, where a small JavaScript client communicates with the FastAPI service."),
  P("Through the dashboard the user can choose one of six tools — Summarize, Extract Text (OCR), Keywords, Classify, Sentiment and Q&A — upload a file and instantly view the processed result. The processed output (raw text, summary, keywords, classification, sentiment, entities and statistics) is stored against the document so that the user can revisit earlier results from a personal document list."),
];

const ch2 = [
  chapter(2, "Background"),
  section("2.1", "Description of the Existing System"),
  P("Traditional handling of documents is largely manual. A user reads each document, types out or copies the required content, and manually writes a summary or notes down the key points. For scanned or image-based documents this is even harder, because the text is not directly selectable and must be retyped. Several stand-alone tools exist for individual tasks — for example a separate OCR program, a separate summariser, or an online translator — but the user must move data between them manually."),
  P("Existing systems therefore suffer from fragmentation (separate tools for separate tasks), repeated manual effort, lack of a single history of processed documents, and no unified, secure, user-specific storage of results."),
  section("2.2", "Circumstances Leading to the New System"),
  P("The rapid maturity of open-source AI libraries — OCR engines such as Tesseract, NLP toolkits such as spaCy, and pre-trained deep-learning models from Hugging Face Transformers — has made it feasible to combine many document-processing capabilities into a single integrated platform. At the same time, modern web frameworks such as Django and FastAPI make it straightforward to expose these capabilities securely over the web. These circumstances motivated the development of IntelliDoc as one unified, intelligent system that performs all common document operations in a single place."),
  section("2.3", "Work Already Carried Out in the Project Domain"),
  P("Document-intelligence and intelligent-document-processing systems are an active area in both research and industry. Commercial platforms provide OCR-plus-AI pipelines, and academic work has explored summarization, classification and question answering over documents. IntelliDoc draws upon these established techniques and assembles them, using freely available open-source components, into a coherent and self-hosted academic project rather than relying on paid cloud services."),
  section("2.4", "Objective of the Project"),
  num("To allow users to upload documents in multiple formats (PDF, PNG, JPG, TXT, DOCX) through a secure web interface."),
  num("To extract text from image and PDF documents using OCR."),
  num("To generate concise summaries, keywords, classifications and sentiment for the extracted text using NLP."),
  num("To provide an interactive question-answering facility over a document’s content."),
  num("To store processed results per user and present them through a clean, responsive dashboard."),
  num("To expose the AI functionality as reusable REST API endpoints through a separate FastAPI service."),
  section("2.5", "What Is to Be Achieved and Method of Measuring Achievement"),
  P("The project aims to deliver a working, end-to-end system in which a user can sign up, log in, upload a document and obtain accurate, useful AI-generated insights. The extent of achievement is measured by: (a) successful and secure user authentication; (b) correct extraction of text from sample documents; (c) generation of relevant summaries, keywords and sentiment; (d) correct storage and retrieval of results; and (e) successful execution of the defined test cases without errors."),
];

const ch3 = [
  chapter(3, "Analysis"),
  section("3.1", "System Requirement Analysis"),
  P("The requirements of the system are divided into functional and non-functional requirements."),
  P([run("Functional Requirements:", { size: 24, bold: true })]),
  bullet("User registration, login and logout with secure password handling."),
  bullet("Uploading of documents with validation of file type and size (maximum 10 MB)."),
  bullet("Text extraction (OCR) from images and PDFs."),
  bullet("Summarization, keyword extraction, classification and sentiment analysis of text."),
  bullet("Question answering over a processed document."),
  bullet("Per-user storage, listing and deletion of documents and their results."),
  P([run("Non-Functional Requirements:", { size: 24, bold: true })]),
  bullet("Security: only authenticated users can access their own documents."),
  bullet("Usability: a clean, responsive interface that works on common browsers."),
  bullet("Reliability: graceful handling of failures so a missing AI model does not crash the application."),
  bullet("Maintainability: clear separation between the web tier and the AI/REST tier."),
  ...blank(1),
  C("Table 3.1 – Hardware and Software Requirements", { runOpts: { bold: true, size: 22 } }),
  makeTable([3000, 6000], [
    ["Component", "Specification"],
    ["Processor", "Intel Core i3 or higher (i5 recommended)"],
    ["RAM", "4 GB minimum (8 GB recommended for AI models)"],
    ["Storage", "2 GB free (additional space for ML models)"],
    ["Operating System", "Windows 10/11, Linux or macOS"],
    ["Language / Runtime", "Python 3.12"],
    ["Web Frameworks", "Django 4.2, FastAPI, Uvicorn"],
    ["AI / NLP Libraries", "pytesseract, spaCy, Transformers, TextBlob"],
    ["Database", "SQLite (PostgreSQL optional)"],
    ["Front-end", "HTML5, CSS3, JavaScript"],
  ]),
  section("3.2", "System Analysis"),
  P("The system is analysed as a set of cooperating modules: an Authentication module (registration, login, profile), a Document module (upload, storage, listing, deletion), an NLP/OCR Engine (text extraction and analysis), and an API module (FastAPI REST endpoints). When a document is uploaded, the Document module saves the file and creates a record, then passes it to the NLP/OCR Engine; the engine returns a structured result that is stored and displayed. This modular decomposition keeps each concern independent and testable."),
  section("3.3", "Information Flow Representation"),
  P("The information flow begins when a user selects a tool and uploads a document. The Django view validates and stores the file, then calls the processing function with the chosen tool. The engine extracts text (using OCR if the input is an image or scanned PDF), performs the requested NLP operation and returns a dictionary of results. These results are saved in the DocumentResult table and rendered on the result page. For question answering, the stored raw text and the user’s question are sent to the engine, and the generated answer is stored in the QASession table and returned to the browser."),
  P("A Level-0 Data-Flow Diagram (Figure 3.2) represents the user as an external entity interacting with a single ‘IntelliDoc Processing’ process, which reads from and writes to the Document, Result and Q&A data stores."),
  section("3.4", "Method / Technology to Be Used"),
  bullet("Python 3.12 as the core programming language."),
  bullet("Django for the web tier — routing, templating, ORM, authentication and the admin site."),
  bullet("FastAPI and Uvicorn for the REST API service exposing NLP/OCR operations."),
  bullet("pytesseract + pdf2image / PyPDF2 for OCR and PDF text extraction."),
  bullet("spaCy for tokenisation, parts of speech and named-entity recognition."),
  bullet("Hugging Face Transformers for summarization and question answering, with TextBlob as a lightweight sentiment fallback."),
  bullet("SQLite for persistence, HTML/CSS/JavaScript for the user interface."),
  section("3.5", "Testing Tools"),
  P("Testing is carried out using Django’s built-in test framework and test client for the web tier, FastAPI’s interactive Swagger documentation (available at /docs) for manually exercising the API endpoints, and manual black-box testing of the user interface across browsers. Sample documents of each supported type are used to validate the extraction and analysis pipeline."),
];

const ch4 = [
  chapter(4, "Design"),
  section("4.1", "System Architecture"),
  P("IntelliDoc follows a layered, service-oriented architecture composed of three layers:"),
  num("Presentation Layer – HTML templates rendered by Django, styled with CSS, with a JavaScript client (api.js) that calls the FastAPI service for AI operations."),
  num("Application Layer – the Django service handling authentication, uploads and persistence, and the FastAPI service handling NLP/OCR over REST."),
  num("Data Layer – an SQLite database storing users, profiles, documents, results and Q&A sessions, together with the uploaded files on disk."),
  P("This separation allows the computationally heavy AI work to run in its own FastAPI process (port 8001) while the Django process (port 8000) remains responsive for normal web interactions. Figure 4.1 illustrates the overall architecture."),
  section("4.2", "Data Design"),
  P("The data design is realised through Django models mapped to database tables by the ORM. The core entities and their key fields are listed in Table 4.1."),
  ...blank(1),
  C("Table 4.1 – Database Schema (Core Entities)", { runOpts: { bold: true, size: 22 } }),
  makeTable([2400, 6600], [
    ["Entity", "Important Fields"],
    ["User (built-in)", "username, email, first_name, last_name, password"],
    ["UserProfile", "user (1-to-1), avatar, bio, documents_processed, created_at"],
    ["Document", "user (FK), title, file, file_type, file_size, tool_used, status, uploaded_at, processed_at"],
    ["DocumentResult", "document (1-to-1), raw_text, summary, keywords, classification, sentiment, sentiment_score, word_count, entities, created_at"],
    ["QASession", "document (FK), question, answer, asked_at"],
  ]),
  P("A UserProfile is automatically created for every new user through a Django post-save signal, ensuring data consistency. Each Document has at most one DocumentResult (one-to-one) and many QASession records (one-to-many). The ER diagram in Figure 4.2 depicts these relationships."),
  section("4.3", "Interface Design"),
  P("The user interface is designed to be clean, modern and responsive. The main screens are: a Home/landing page; Sign-up and Login pages; a Dashboard presenting the six tools and document statistics; an Upload page for the selected tool; a Result page showing the extracted text, summary, keywords, sentiment and a Q&A box; a My Documents list; and a Profile page. A common base template provides a consistent navigation bar, a flash-message area for feedback, and a footer. Figure 4.3 shows the navigation flow between these screens."),
];

const ch5 = [
  chapter(5, "Testing"),
  section("5.1", "Scope of Testing"),
  P("Testing covers the authentication flow, the document upload and validation logic, the OCR/NLP processing pipeline, the storage and retrieval of results, and the REST API endpoints. The goal is to confirm that each module behaves correctly in isolation (unit testing) and that the modules work together correctly (integration testing), and to verify that invalid input is handled gracefully."),
  section("5.2", "Test Plan"),
  bullet("Unit testing of authentication views (sign-up, login, logout) using Django’s test client."),
  bullet("Validation testing of uploads — rejecting unsupported file types and files larger than 10 MB."),
  bullet("Integration testing of the upload-to-result pipeline for each supported file type."),
  bullet("API testing of FastAPI endpoints through the Swagger UI at /docs."),
  bullet("User-interface testing across Chrome and Edge browsers."),
  section("5.3", "Test Case Design"),
  P("Test cases are designed to cover both valid (positive) and invalid (negative) scenarios. For example, signing up with valid details should create a user and redirect to the dashboard, while signing up with a mismatched password should display a clear error message and not create a user. During development a defect was identified in which a duplicate user-profile was being created after sign-up; it was corrected so that the profile is created exactly once, and a regression test now confirms the sign-up and login flow succeeds end-to-end."),
  section("5.4", "Sample Test Data and Results"),
  C("Table 5.1 – Test Cases and Results", { runOpts: { bold: true, size: 22 } }),
  makeTable([700, 2700, 3100, 1500, 1000], [
    ["ID", "Test Case", "Expected Result", "Actual", "Status"],
    ["T1", "Sign up with valid details", "User created, redirected to dashboard", "As expected", "Pass"],
    ["T2", "Sign up with mismatched passwords", "Error shown, no user created", "As expected", "Pass"],
    ["T3", "Login with correct credentials", "Logged in, dashboard shown", "As expected", "Pass"],
    ["T4", "Login with wrong password", "‘Invalid username or password’", "As expected", "Pass"],
    ["T5", "Upload a .txt file to Summarize", "Summary and statistics generated", "As expected", "Pass"],
    ["T6", "Upload an image to Extract Text", "Text extracted via OCR", "As expected", "Pass"],
    ["T7", "Upload unsupported .exe file", "Upload rejected with message", "As expected", "Pass"],
    ["T8", "Ask a question on a document", "Relevant answer returned and stored", "As expected", "Pass"],
  ]),
];

const ch6 = [
  chapter(6, "Limitations"),
  section("6.1", "Limitations"),
  bullet("OCR accuracy depends on the quality of the scanned image; very noisy or handwritten documents may not be read correctly."),
  bullet("The deep-learning summarization and question-answering models are large and require significant memory and download time; on low-resource machines lightweight fallbacks are used, which give less detailed results."),
  bullet("The system currently processes documents synchronously, so very large files can take longer to return a result."),
  bullet("SQLite, used by default, is suitable for development and single-user use but should be replaced by PostgreSQL for heavy multi-user deployment."),
  bullet("Language support for OCR and NLP is presently focused on English."),
];

const ch7 = [
  chapter(7, "Summary and Conclusions"),
  P("IntelliDoc successfully demonstrates the integration of OCR and NLP techniques into a single, secure and user-friendly web application for document intelligence. The system allows users to upload documents and automatically obtain extracted text, summaries, keywords, classifications, sentiment and answers to their questions, all stored and presented through a clean dashboard."),
  P("The project achieved its defined objectives: a working authentication system, a robust upload and processing pipeline, a modular NLP/OCR engine with graceful fallbacks, and a separate FastAPI service exposing the AI capabilities as reusable REST endpoints. The defects found during testing — notably the sign-up profile-creation issue — were resolved, and the final system passes all the designed test cases."),
  P("In conclusion, IntelliDoc shows how freely available open-source AI libraries and modern Python web frameworks can be combined to build a practical tool that meaningfully reduces the manual effort involved in reading and understanding documents."),
];

const ch8 = [
  chapter(8, "Future Scope"),
  bullet("Adding support for multiple languages in both OCR and NLP processing."),
  bullet("Introducing asynchronous/background processing (for example using Celery) so that large documents are processed without blocking the user."),
  bullet("Migrating to PostgreSQL and deploying the system on a cloud platform for multi-user scalability."),
  bullet("Adding document translation and table/figure extraction tools."),
  bullet("Enhancing the question-answering module with retrieval-augmented generation over multiple documents."),
  bullet("Providing export of results to PDF or Word and integration with cloud storage services."),
];

const appendix = [
  chapter("A", "Appendix"),
  P([run("A.1 Technology Stack Summary", { size: 24, bold: true })]),
  bullet("Back-end: Python 3.12, Django 4.2, FastAPI, Uvicorn."),
  bullet("AI/NLP: pytesseract (OCR), spaCy (NER/tokenisation), Hugging Face Transformers (summarization, Q&A), TextBlob (sentiment fallback)."),
  bullet("Database: SQLite (PostgreSQL optional)."),
  bullet("Front-end: HTML5, CSS3, JavaScript."),
  P([run("A.2 Module / URL Overview", { size: 24, bold: true })]),
  makeTable([3200, 5800], [
    ["URL / Endpoint", "Purpose"],
    ["/users/signup/", "User registration"],
    ["/users/login/", "User login"],
    ["/dashboard/", "Tool dashboard and statistics"],
    ["/documents/upload/<tool>/", "Upload a document for a chosen tool"],
    ["/documents/result/<id>/", "View processed result"],
    ["/documents/ask/<id>/", "Ask a question about a document"],
    [":8001/docs", "FastAPI interactive API documentation"],
  ]),
  P([run("A.3 Running the Application", { size: 24, bold: true })]),
  num("Create a virtual environment and install the dependencies from requirements.txt."),
  num("Apply database migrations using python manage.py migrate."),
  num("Start the Django server on port 8000 and the FastAPI server on port 8001."),
  num("Open http://127.0.0.1:8000 in a browser, sign up and begin processing documents."),
];

const bibliography = [
  chapter("B", "Bibliography"),
  num("Django Software Foundation, “Django Documentation,” https://docs.djangoproject.com/."),
  num("S. Ramírez, “FastAPI Documentation,” https://fastapi.tiangolo.com/."),
  num("Explosion AI, “spaCy: Industrial-Strength Natural Language Processing,” https://spacy.io/."),
  num("Hugging Face, “Transformers Documentation,” https://huggingface.co/docs/transformers/."),
  num("Google, “Tesseract OCR,” https://github.com/tesseract-ocr/tesseract."),
  num("M. Lutz, Learning Python, 5th ed., O’Reilly Media, 2013."),
  num("D. Jurafsky and J. H. Martin, Speech and Language Processing, 3rd ed. (draft), 2023."),
  num("Mozilla Developer Network, “HTML, CSS and JavaScript References,” https://developer.mozilla.org/."),
];

// ───────────────────────── Assemble document ─────────────────────────
const children = [
  ...cover, ...approval, ...declaration, ...certificate, ...acknowledgement,
  ...abstract, ...toc, ...listFigures, ...listTables, ...abbreviations,
  ...ch1, ...ch2, ...ch3, ...ch4, ...ch5, ...ch6, ...ch7, ...ch8,
  ...appendix, ...bibliography,
];

const doc = new Document({
  creator: STUDENT,
  title: TITLE,
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 32, bold: true, color: "000000" },
        paragraph: { spacing: { before: 240, after: 200 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 28, bold: true, color: "000000" },
        paragraph: { spacing: { before: 180, after: 120 }, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•",
        alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: "nums", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.",
        alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    ],
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 }, // A4
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1620 },
      },
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [run("", {}), new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 20 })],
        })],
      }),
    },
    children,
  }],
});

Packer.toBuffer(doc).then((buffer) => {
  const out = "E:/Development/golu-project/report/IntelliDoc_Project_Report_Ritesh_Patil.docx";
  fs.writeFileSync(out, buffer);
  console.log("WROTE: " + out + "  (" + buffer.length + " bytes)");
});
