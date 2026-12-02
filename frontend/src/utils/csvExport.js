import { formatDate } from './academicData';

function escapeCsvCell(val) {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportStudentsToCsv(students = [], filename = 'students-export.csv') {
  if (!students.length) return;

  const headers = [
    'Student ID',
    'Full Name',
    'Register Number',
    'Gender',
    'Date of Birth',
    'Email',
    'Mobile Number',
    'Department',
    'Course',
    'Year of Study',
    'Academic Semester',
    'Status',
    'Admission Date',
    'Address',
    'City',
    'State',
    'Pincode',
    'Parent/Guardian Name',
    'Parent Contact Number',
    'Registered At',
  ];

  const rows = students.map((s) => [
    s.studentId,
    s.fullName,
    s.registerNumber,
    s.gender,
    formatDate(s.dateOfBirth),
    s.email,
    s.mobileNumber,
    s.department,
    s.course,
    s.yearOfStudy,
    s.academicSemester,
    s.status,
    formatDate(s.admissionDate),
    s.address,
    s.city,
    s.state,
    s.pincode,
    s.parentName,
    s.parentContactNumber,
    formatDate(s.createdAt),
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
