const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../server');

let mongoServer;
let server;
let baseUrl;

const sampleStudent = {
  fullName: 'Aarav Sharma',
  dateOfBirth: '2004-05-14',
  gender: 'Male',
  email: 'aarav.sharma@courseflow.edu',
  mobileNumber: '+91 9876543210',
  department: 'Computer Science',
  course: 'B.Tech Computer Science',
  yearOfStudy: '2nd Year',
  academicSemester: 'Semester 4',
  registerNumber: 'REG2026CS001',
  address: '42 Innovation Park, Tech Avenue',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560001',
  parentName: 'Rajesh Sharma',
  parentContactNumber: '+91 9876501234',
  admissionDate: '2025-08-01',
  status: 'Active',
};

test.before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

test('Full student CRUD, validation, duplicate prevention, search, and stats lifecycle', async () => {
  // 1. Health endpoint
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200);
  const healthBody = await healthRes.json();
  assert.equal(healthBody.success, true);

  // 2. Next student ID preview
  const nextIdRes = await fetch(`${baseUrl}/students/next-id`);
  assert.equal(nextIdRes.status, 200);
  const nextIdBody = await nextIdRes.json();
  assert.match(nextIdBody.data.nextStudentId, /^STU-\d{4}-0001$/);

  // 3. Invalid payload rejected with field errors
  const badRes = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName: 'X', email: 'not-an-email' }),
  });
  assert.equal(badRes.status, 400);
  const badBody = await badRes.json();
  assert.equal(badBody.success, false);
  assert.ok(badBody.errors.email);

  // 4. Create first student
  const createRes = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sampleStudent),
  });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.equal(created.success, true);
  assert.match(created.data.studentId, /^STU-\d{4}-0001$/);
  const createdId = created.data._id;

  // 5. Duplicate email / register number prevented
  const dupRes = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sampleStudent),
  });
  assert.equal(dupRes.status, 409);
  const dupBody = await dupRes.json();
  assert.ok(dupBody.errors.email);
  assert.ok(dupBody.errors.registerNumber);

  // 6. Retrieve all students & search
  const listRes = await fetch(`${baseUrl}/students`);
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.equal(listBody.data.length, 1);

  const searchRes = await fetch(`${baseUrl}/students/search?q=REG2026CS001`);
  assert.equal(searchRes.status, 200);
  const searchBody = await searchRes.json();
  assert.equal(searchBody.data.length, 1);

  // 7. Get single student by ID
  const singleRes = await fetch(`${baseUrl}/students/${createdId}`);
  assert.equal(singleRes.status, 200);
  const singleBody = await singleRes.json();
  assert.equal(singleBody.data.fullName, 'Aarav Sharma');

  // 8. Update student & toggle status
  const updateRes = await fetch(`${baseUrl}/students/${createdId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...sampleStudent, city: 'Mysuru', yearOfStudy: '3rd Year' }),
  });
  assert.equal(updateRes.status, 200);
  const updatedBody = await updateRes.json();
  assert.equal(updatedBody.data.city, 'Mysuru');

  const statusRes = await fetch(`${baseUrl}/students/${createdId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Inactive' }),
  });
  assert.equal(statusRes.status, 200);
  const statusBody = await statusRes.json();
  assert.equal(statusBody.data.status, 'Inactive');

  // 9. Stats reflect real DB state
  const statsRes = await fetch(`${baseUrl}/students/stats`);
  assert.equal(statsRes.status, 200);
  const statsBody = await statsRes.json();
  assert.equal(statsBody.data.summary.totalStudents, 1);
  assert.equal(statsBody.data.summary.inactiveStudents, 1);
  assert.equal(statsBody.data.genderStats.Male, 1);

  // 10. Delete student permanently
  const delRes = await fetch(`${baseUrl}/students/${createdId}`, { method: 'DELETE' });
  assert.equal(delRes.status, 200);

  const afterDelRes = await fetch(`${baseUrl}/students/${createdId}`);
  assert.equal(afterDelRes.status, 404);
});

test('Multipart profile photo upload, filtering, pagination, and cleanup', async () => {
  const form = new FormData();
  Object.entries({
    ...sampleStudent,
    fullName: 'Diya Menon',
    email: 'diya.menon@courseflow.edu',
    registerNumber: 'REG2026DS002',
    gender: 'Female',
    department: 'Data Science & AI',
    course: 'B.Tech AI & Data Science',
  }).forEach(([k, v]) => form.append(k, v));

  // 1x1 valid PNG bytes
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  form.append('profilePhoto', new Blob([pngBytes], { type: 'image/png' }), 'avatar.png');

  const createRes = await fetch(`${baseUrl}/students`, { method: 'POST', body: form });
  assert.equal(createRes.status, 201);
  const created = await createRes.json();
  assert.ok(created.data.profilePhoto.startsWith('/uploads/student-'));

  const serverRoot = baseUrl.replace(/\/api$/, '');
  const imgRes = await fetch(`${serverRoot}${created.data.profilePhoto}`);
  assert.equal(imgRes.status, 200);

  const filterRes = await fetch(
    `${baseUrl}/students?department=${encodeURIComponent('Data Science & AI')}&gender=Female&page=1&limit=5`
  );
  assert.equal(filterRes.status, 200);
  const filterBody = await filterRes.json();
  assert.equal(filterBody.data.length, 1);
  assert.equal(filterBody.pagination.total, 1);

  const delRes = await fetch(`${baseUrl}/students/${created.data._id}`, { method: 'DELETE' });
  assert.equal(delRes.status, 200);

  const imgAfterDel = await fetch(`${serverRoot}${created.data.profilePhoto}`);
  assert.equal(imgAfterDel.status, 404);
});

test('Career Hub modules: Resume Builder, Skill Assessment, Course Recommendations, Alumni Network, Event Certificates', async () => {
  // Create a student to test all 5 modules against
  const createRes = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...sampleStudent,
      fullName: 'Rhea Kapoor',
      email: 'rhea.kapoor@courseflow.edu',
      registerNumber: 'REG2026CS099',
    }),
  });
  assert.equal(createRes.status, 201);
  const studentId = (await createRes.json()).data._id;

  // 1. Resume Builder upsert & fetch
  const resumePut = await fetch(`${baseUrl}/hub/resumes/${studentId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      headline: 'Full-Stack React & Node Developer',
      summary: 'Built scalable academic platforms.',
      skills: ['React.js', 'Node.js', 'MongoDB'],
      projects: [{ title: 'CourseFlow', techStack: 'MERN', description: 'Student OS' }],
      achievements: ['Dean List 2026'],
    }),
  });
  assert.equal(resumePut.status, 200);
  const resumeGet = await fetch(`${baseUrl}/hub/resumes/${studentId}`);
  const resumeBody = await resumeGet.json();
  assert.equal(resumeBody.data.resume.skills.length, 3);

  // 2. Skill Assessment 500-question bank, 20-question randomized start, submit & history
  const topicsRes = await fetch(`${baseUrl}/hub/assessments/topics`);
  assert.equal(topicsRes.status, 200);
  const topicsBody = await topicsRes.json();
  assert.equal(topicsBody.meta.totalBankQuestions, 500);
  assert.equal(topicsBody.meta.questionsPerTest, 20);
  assert.equal(topicsBody.data.length, 10);

  const startRes = await fetch(`${baseUrl}/hub/assessments/topics/javascript-react/start`);
  assert.equal(startRes.status, 200);
  const startData = (await startRes.json()).data;
  assert.equal(startData.questions.length, 20);
  assert.equal(startData.questions[0].correctIndex, undefined);

  const submitRes = await fetch(`${baseUrl}/hub/assessments/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studentId,
      topicId: 'javascript-react',
      questionIds: startData.questions.map((q) => q.id),
      answers: { [startData.questions[0].id]: 1 },
      durationSeconds: 120,
    }),
  });
  assert.equal(submitRes.status, 201);
  const evalBody = await submitRes.json();
  assert.equal(evalBody.data.attempt.totalQuestions, 20);
  assert.equal(evalBody.data.breakdown.length, 20);

  // 3. Course Recommendations (100-course multi-topic catalog) & Save
  const recRes = await fetch(
    `${baseUrl}/hub/courses/recommendations?studentId=${studentId}&careerGoal=${encodeURIComponent(
      'Full-Stack Software Engineer'
    )}`
  );
  assert.equal(recRes.status, 200);
  const recData = (await recRes.json()).data;
  assert.equal(recData.totalCatalogSize, 100);
  assert.equal(recData.availableTopics.length, 10);
  assert.ok(recData.levelBreakdown.Beginner >= 30);
  assert.ok(recData.levelBreakdown.Intermediate >= 30);
  assert.ok(recData.levelBreakdown.Advanced >= 30);
  assert.equal(recData.recommendations.length, 100);

  const saveCourseRes = await fetch(`${baseUrl}/hub/courses/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studentId,
      interests: ['Web Development'],
      careerGoal: 'Full-Stack Software Engineer',
      toggleCourse: recData.recommendations[0],
    }),
  });
  assert.equal(saveCourseRes.status, 200);

  // 4. Alumni Network & Mentorship Request
  const alumniRes = await fetch(`${baseUrl}/hub/alumni`);
  assert.equal(alumniRes.status, 200);
  const alumniList = (await alumniRes.json()).data.alumni;
  assert.ok(alumniList.length > 0);

  const mentorReqRes = await fetch(`${baseUrl}/hub/alumni/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studentId,
      alumniId: alumniList[0]._id,
      topic: 'Resume Critique',
      message: 'Would love your feedback on my full-stack portfolio.',
    }),
  });
  assert.equal(mentorReqRes.status, 201);

  // 5. Event Certificates
  const certRes = await fetch(`${baseUrl}/hub/certificates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      studentId,
      eventName: 'CrimsonHack 2026',
      eventCategory: 'Hackathon',
      role: 'Winner',
      eventDate: '2026-10-15',
    }),
  });
  assert.equal(certRes.status, 201);
  const certData = (await certRes.json()).data;
  assert.match(certData.certificateId, /^CERT-\d{4}-\d{4}$/);

  // Cleanup test student
  await fetch(`${baseUrl}/students/${studentId}`, { method: 'DELETE' });
});

test('Campus Systems: Digital Portfolio, Placement Tracking, Document Verification, and Smart Reminders', async () => {
  const createRes = await fetch(`${baseUrl}/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...sampleStudent,
      fullName: 'Karan Verma',
      email: 'karan.verma@courseflow.edu',
      registerNumber: 'REG2026CS150',
      yearOfStudy: '4th Year',
    }),
  });
  assert.equal(createRes.status, 201);
  const studentId = (await createRes.json()).data._id;

  // 1. Digital Portfolio
  const portPut = await fetch(`${baseUrl}/systems/portfolio/${studentId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      slug: 'karan-verma-2026',
      tagline: 'Distributed Systems Engineer',
      skills: ['TypeScript', 'React', 'MongoDB'],
      projects: [{ title: 'CloudMesh', techStack: 'Node/Docker', description: 'Service router' }],
      achievements: ['ICPC Regionalist'],
    }),
  });
  assert.equal(portPut.status, 200);
  const portGet = await fetch(`${baseUrl}/systems/portfolio/karan-verma-2026`);
  assert.equal(portGet.status, 200);
  assert.equal((await portGet.json()).data.student.fullName, 'Karan Verma');

  // 2. Placement Tracking System
  const placeRes = await fetch(`${baseUrl}/systems/placements?studentId=${studentId}&cgpa=8.5&backlogs=0`);
  assert.equal(placeRes.status, 200);
  const placeData = (await placeRes.json()).data;
  assert.ok(placeData.drives.length > 0);
  const eligibleDrive = placeData.drives.find((d) => d.eligibility?.isEligible);
  assert.ok(eligibleDrive);

  const applyRes = await fetch(`${baseUrl}/systems/placements/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, driveId: eligibleDrive._id, cgpa: 8.5, activeBacklogs: 0 }),
  });
  assert.equal(applyRes.status, 201);
  const appId = (await applyRes.json()).data._id;

  const offerRes = await fetch(`${baseUrl}/systems/placements/applications/${appId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stage: 'Offered', offerPackageLpa: 25.0 }),
  });
  assert.equal(offerRes.status, 200);
  assert.equal((await offerRes.json()).data.stage, 'Offered');

  // 3. Smart Document Verification
  const docForm = new FormData();
  docForm.append('studentId', studentId);
  docForm.append('documentType', 'Government ID Proof');
  docForm.append('documentTitle', 'Student National ID');
  docForm.append('file', new Blob(['%PDF-1.4 test'], { type: 'application/pdf' }), 'id-proof.pdf');

  const docUploadRes = await fetch(`${baseUrl}/systems/documents`, { method: 'POST', body: docForm });
  assert.equal(docUploadRes.status, 201);
  const docId = (await docUploadRes.json()).data._id;

  const reviewRes = await fetch(`${baseUrl}/systems/documents/${docId}/review`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ verificationStatus: 'Verified', adminRemarks: 'Verified OK' }),
  });
  assert.equal(reviewRes.status, 200);
  assert.equal((await reviewRes.json()).data.verificationStatus, 'Verified');

  await fetch(`${baseUrl}/systems/documents/${docId}`, { method: 'DELETE' });

  // 4. Smart Reminder System
  const genRes = await fetch(`${baseUrl}/systems/reminders/generate-smart/${studentId}`, {
    method: 'POST',
  });
  assert.equal(genRes.status, 201);
  const remListRes = await fetch(`${baseUrl}/systems/reminders?studentId=${studentId}`);
  const remListBody = await remListRes.json();
  assert.equal(remListBody.data.reminders.length, 4);

  const firstRemId = remListBody.data.reminders[0]._id;
  const doneRes = await fetch(`${baseUrl}/systems/reminders/${firstRemId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Completed' }),
  });
  assert.equal(doneRes.status, 200);
  assert.equal((await doneRes.json()).data.status, 'Completed');

  // Cleanup test student
  await fetch(`${baseUrl}/students/${studentId}`, { method: 'DELETE' });
});


test('Auth: Create Account registers student without mobile number, Sign In, and /me verification', async () => {
  const accountPayload = {
    fullName: 'Meera Nair',
    email: 'meera.nair@courseflow.edu',
    password: 'Password123!',
    dateOfBirth: '2005-03-21',
    gender: 'Female',
    department: 'Computer Science',
    course: 'B.Tech Computer Science',
    yearOfStudy: '1st Year',
    academicSemester: 'Semester 2',
    registerNumber: 'REG2026CS777',
    address: '12 Palm Grove',
    city: 'Kochi',
    state: 'Kerala',
    pincode: '682001',
    parentName: 'Suresh Nair',
    admissionDate: '2026-08-01',
  };

  // Register account without any mobile number
  const regRes = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(accountPayload),
  });
  assert.equal(regRes.status, 201);
  const regBody = await regRes.json();
  assert.ok(regBody.data.token);
  assert.equal(regBody.data.user.student.mobileNumber, '');
  assert.equal(regBody.data.user.student.registerNumber, 'REG2026CS777');

  // Duplicate account prevented
  const dupRes = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(accountPayload),
  });
  assert.equal(dupRes.status, 409);

  // Sign In with email & password
  const loginRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: accountPayload.email, password: accountPayload.password }),
  });
  assert.equal(loginRes.status, 200);
  const loginBody = await loginRes.json();
  assert.ok(loginBody.data.token);

  // Verify /me with Bearer token
  const meRes = await fetch(`${baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${loginBody.data.token}` },
  });
  assert.equal(meRes.status, 200);
  const meBody = await meRes.json();
  assert.equal(meBody.data.email, accountPayload.email);

  // Cleanup student
  await fetch(`${baseUrl}/students/${regBody.data.user.student._id}`, { method: 'DELETE' });
});
