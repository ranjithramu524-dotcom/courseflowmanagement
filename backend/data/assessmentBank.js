const javascriptReact = require('./questionBank/javascriptReact');
const pythonDsa = require('./questionBank/pythonDsa');
const sqlDatabases = require('./questionBank/sqlDatabases');
const nodeArchitecture = require('./questionBank/nodeArchitecture');
const javaSpring = require('./questionBank/javaSpring');
const cppSystems = require('./questionBank/cppSystems');
const cloudDevops = require('./questionBank/cloudDevops');
const aiMachineLearning = require('./questionBank/aiMachineLearning');
const cybersecurity = require('./questionBank/cybersecurity');
const uiuxWebStandards = require('./questionBank/uiuxWebStandards');
const { COURSE_CATALOG } = require('./courseCatalog');

const ASSESSMENT_TOPICS = [
  javascriptReact,
  pythonDsa,
  sqlDatabases,
  nodeArchitecture,
  javaSpring,
  cppSystems,
  cloudDevops,
  aiMachineLearning,
  cybersecurity,
  uiuxWebStandards,
];

const TOTAL_QUESTION_BANK_SIZE = ASSESSMENT_TOPICS.reduce(
  (sum, topic) => sum + topic.questions.length,
  0
);

const QUESTIONS_PER_TEST = 20;

const DEFAULT_ALUMNI = [
  {
    fullName: 'Ananya Krishnan',
    graduationYear: 2021,
    department: 'Computer Science',
    company: 'Atlassian',
    role: 'Senior Full-Stack Engineer',
    location: 'Bengaluru, India',
    expertise: ['React.js', 'System Design', 'Node.js', 'Career Coaching'],
    email: 'ananya.krishnan@alumni.courseflow.edu',
    linkedin: 'https://linkedin.com/in/ananya-krishnan',
    bio: 'Leading developer productivity tooling at Atlassian. Happy to review resumes, conduct mock frontend interviews, and mentor final-year students.',
    availableForMentorship: true,
  },
  {
    fullName: 'Vikramaditya Rao',
    graduationYear: 2019,
    department: 'Data Science & AI',
    company: 'Google DeepMind',
    role: 'Applied ML Engineer',
    location: 'London / Remote',
    expertise: ['Python', 'Deep Learning', 'PyTorch', 'Research Publications'],
    email: 'vikram.rao@alumni.courseflow.edu',
    linkedin: 'https://linkedin.com/in/vikramaditya-rao',
    bio: 'Passionate about bridging academic ML research with production inference systems. Open to guiding students on AI capstones and MS applications.',
    availableForMentorship: true,
  },
  {
    fullName: 'Meera Deshmukh',
    graduationYear: 2020,
    department: 'Information Technology',
    company: 'Stripe',
    role: 'Staff Backend & Payments Engineer',
    location: 'Singapore',
    expertise: ['Distributed Systems', 'MongoDB', 'API Security', 'Microservices'],
    email: 'meera.deshmukh@alumni.courseflow.edu',
    linkedin: 'https://linkedin.com/in/meera-deshmukh',
    bio: 'Architecting high-reliability payment ledgers. Mentors students in backend engineering, database tuning, and internship readiness.',
    availableForMentorship: true,
  },
  {
    fullName: 'Karthik Subramanian',
    graduationYear: 2018,
    department: 'Electronics & Communication',
    company: 'NVIDIA',
    role: 'Embedded & Edge Systems Lead',
    location: 'Pune, India',
    expertise: ['Embedded C', 'VLSI', 'Edge AI', 'Robotics'],
    email: 'karthik.s@alumni.courseflow.edu',
    linkedin: 'https://linkedin.com/in/karthik-subramanian',
    bio: 'Working on edge acceleration hardware. Love mentoring ECE and Mechanical students transitioning into robotics and embedded software.',
    availableForMentorship: true,
  },
  {
    fullName: 'Sneha Chatterjee',
    graduationYear: 2022,
    department: 'Business Administration',
    company: 'Razorpay',
    role: 'Product Manager — Growth',
    location: 'Bengaluru, India',
    expertise: ['Product Strategy', 'SQL Analytics', 'UX Discovery', 'Case Prep'],
    email: 'sneha.chatterjee@alumni.courseflow.edu',
    linkedin: 'https://linkedin.com/in/sneha-chatterjee',
    bio: 'Transitioned from campus tech clubs to fintech product management. Available for product portfolio critiques and APM interview prep.',
    availableForMentorship: true,
  },
  {
    fullName: 'Rohan Malhotra',
    graduationYear: 2020,
    department: 'Computer Science',
    company: 'Cloudflare',
    role: 'Security & Edge Network Engineer',
    location: 'Austin, TX',
    expertise: ['Cybersecurity', 'Kubernetes', 'Cloud Infrastructure', 'Go'],
    email: 'rohan.malhotra@alumni.courseflow.edu',
    linkedin: 'https://linkedin.com/in/rohan-malhotra',
    bio: 'Securing edge workloads globally. Reach out for DevOps roadmaps, open-source contribution tips, and security certifications.',
    availableForMentorship: true,
  },
];

module.exports = {
  ASSESSMENT_TOPICS,
  TOTAL_QUESTION_BANK_SIZE,
  QUESTIONS_PER_TEST,
  COURSE_CATALOG,
  DEFAULT_ALUMNI,
};
