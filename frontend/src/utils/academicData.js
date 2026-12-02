export const DEPARTMENTS = [
  'Computer Science',
  'Information Technology',
  'Data Science & AI',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Civil Engineering',
  'Business Administration',
  'Biotechnology',
];

export const COURSES_BY_DEPARTMENT = {
  'Computer Science': [
    'B.Tech Computer Science',
    'B.E. Computer Science',
    'B.Sc Computer Science',
    'MCA',
    'M.Tech Computer Science',
  ],
  'Information Technology': [
    'B.Tech Information Technology',
    'BCA',
    'B.Sc Information Technology',
    'M.Tech Information Technology',
  ],
  'Data Science & AI': [
    'B.Tech AI & Data Science',
    'B.Sc Data Science',
    'M.Tech Artificial Intelligence',
    'M.Sc Data Analytics',
  ],
  'Electronics & Communication': [
    'B.Tech Electronics & Communication',
    'B.E. ECE',
    'M.Tech VLSI & Embedded Systems',
  ],
  'Mechanical Engineering': [
    'B.Tech Mechanical Engineering',
    'B.E. Mechanical Engineering',
    'M.Tech Robotics & Automation',
  ],
  'Civil Engineering': [
    'B.Tech Civil Engineering',
    'B.E. Civil Engineering',
    'M.Tech Structural Engineering',
  ],
  'Business Administration': [
    'BBA',
    'MBA Finance & Analytics',
    'MBA Operations & Strategy',
    'B.Com Honors',
  ],
  Biotechnology: [
    'B.Tech Biotechnology',
    'B.Sc Biotechnology',
    'M.Sc Bioinformatics',
  ],
};

export const ALL_COURSES = Array.from(
  new Set(Object.values(COURSES_BY_DEPARTMENT).flat())
);

export const YEARS_OF_STUDY = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

export const ACADEMIC_SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

export const GENDERS = ['Male', 'Female', 'Other'];

export const STATUS_OPTIONS = ['Active', 'Inactive'];

export const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

export function getPhotoUrl(photoPath) {
  if (!photoPath) return '';
  if (photoPath.startsWith('http://') || photoPath.startsWith('https://') || photoPath.startsWith('blob:') || photoPath.startsWith('data:')) {
    return photoPath;
  }
  return `${SERVER_URL}${photoPath.startsWith('/') ? '' : '/'}${photoPath}`;
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'ST';
}

export function formatDate(dateVal) {
  if (!dateVal) return '—';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function toInputDate(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

export function calculateAge(dob) {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}
