import type { PoseName } from "@/components/world/poses";

export const profile = {
  name: "Muhammad Nauman",
  email: "hmisanonymous@gmail.com",
  github: "https://github.com/Nauman-Ashiq",
  linkedin: "https://www.linkedin.com/in/muhammad-nauman-1b9664319/",
  resume: "/muhammad-nauman-resume.pdf",
};

export const sections = [
  { id: "work", label: "Work" },
  { id: "skills", label: "Skills" },
  { id: "path", label: "Path" },
  { id: "contact", label: "Contact" },
];

export type Project = {
  name: string;
  pose: PoseName;
  summary: string;
  body: string;
  details: string[];
  tools: string;
  code?: string;
  site?: string;
  image?: { src: string; alt: string };
};

export const projects: Project[] = [
  {
    name: "ExamCore",
    pose: "exam",
    summary: "An exam system for a university computer lab.",
    body: "Students sit the exam in a full-screen window that stays open until they submit. The server holds the answers, picks the questions and keeps the time.",
    details: [
      "Questions are drawn at random for each attempt, and the correct answers never reach the student's computer.",
      "Every answer saves on click. If a computer crashes, the student signs in again and carries on with the time that was left.",
      "Staff import question banks from Excel, CSV or JSON, publish exams with an access code and watch progress live.",
    ],
    tools: "C#, ASP.NET Core 8, SQL Server, Windows Forms, Next.js",
    code: "https://github.com/Nauman-Ashiq/Exam-Pro",
    image: { src: "/work/examcore.webp", alt: "ExamCore exam screen with a question, four choices and a timer, shown with test data" },
  },
  {
    name: "Web vulnerability scanner",
    pose: "scan",
    summary: "A desktop tool that checks websites for common weaknesses.",
    body: "Point it at a site you have permission to test. It checks the site's defences, ranks what it finds by severity and writes the report.",
    details: [
      "Checks security headers, content security policy, cookies, cross-origin rules and transport security.",
      "Looks for exposed files, directory listings and error messages that give too much away.",
      "Each finding comes with a severity, the evidence and a suggested fix. Reports export to HTML or CSV.",
    ],
    tools: "C#, .NET 8, Windows Forms",
    code: "https://github.com/Nauman-Ashiq/Web-Application-Vulnerability-Assessment-Platform",
  },
  {
    name: "Ameer Hamza",
    pose: "tower",
    summary: "A 3D portfolio for an architectural designer.",
    body: "The site opens on a twisting tower that visitors can turn and take apart, then moves through the designer's projects.",
    details: [
      "The tower is drawn live in the browser, with controls to rotate it, pull it apart and pause it.",
      "Each project has its own page.",
      "It is live on Vercel.",
    ],
    tools: "TypeScript, Next.js, React Three Fiber, GSAP",
    site: "https://portfolio-muhammad-ameer-hamza.vercel.app",
    code: "https://github.com/Nauman-Ashiq/PORTFOLIO_MUHAMMAD-AMEER-HAMZA",
    image: { src: "/work/ameer-hamza.webp", alt: "Home page of the Ameer Hamza portfolio, with a glowing twisted tower of slabs" },
  },
  {
    name: "Hostel rooms",
    pose: "hostel",
    summary: "A C++ program that gives students beds and keeps the queue fair.",
    body: "It assigns the first free room in a category, refuses double bookings and hands a freed bed to whoever has waited longest.",
    details: [
      "Single and shared rooms have their own capacity and monthly fee.",
      "When a room category is full, students join a first come, first served waiting list.",
      "Checking a student out places the next person in the queue automatically.",
    ],
    tools: "C++, object-oriented design, standard library containers",
    code: "https://github.com/Nauman-Ashiq/HOSTEL-MANAGEMET-",
  },
];

export const smallerBuilds: { name: string; what: string; tools: string; code?: string }[] = [
  { name: "Port scanner", what: "Scans a range of ports on a host and lists the open ones.", tools: "Python, sockets" },
  { name: "System monitor", what: "Graphs processor, memory, disk and network use.", tools: "Python, C++" },
  { name: "Product store", what: "A shop front with product listings and a cart.", tools: "HTML, CSS, JavaScript", code: "https://github.com/Nauman-Ashiq/product-sell-web" },
];

export const skillGroups = [
  { name: "Languages", color: "#eaf3f6", ink: "#06264a", items: ["C#", "C++", "JavaScript", "TypeScript", "Python", "Bash", "Assembly"] },
  { name: "Building", color: "#8dbddc", ink: "#06264a", items: ["ASP.NET Core", "SQL Server", "React", "Next.js", "HTML", "CSS", "Git"] },
  { name: "Testing", color: "#2468a4", ink: "#ffffff", items: ["Burp Suite", "Nmap", "OWASP Top 10", "API security", "Kali Linux", "Networking"] },
];

export const path = [
  { year: "2020", title: "FSc Pre-Engineering", place: "Govt Post Graduate College, Mandi Bahauddin", text: "Two years of maths, physics and chemistry." },
  { year: "2022", title: "BSc Software Engineering", place: "University of Rasul, Mandi Bahauddin", text: "Programming, software design and web development, through 2026." },
  { year: "2023", title: "Bug hunter", place: "Self-employed", text: "Looked for security bugs in company websites and reported them." },
  { year: "2024", title: "Instructor", place: "NH Group", text: "Taught students web development and testing." },
  { year: "2025", title: "Web developer", place: "NH Group", text: "Building and testing websites at my own company, to the present day." },
  { year: "2026", title: "Ethical Hacker certificate", place: "Cisco", text: "Follows Linux Unhatched (Cisco), Dark Web Analyst (Hack4r Learn) and the Mr Robot CTF (TryHackMe) in 2025." },
];
