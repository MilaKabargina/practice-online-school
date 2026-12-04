const appElement = document.getElementById('app');
const roleSwitcher = document.getElementById('role-switcher');
const data = window.schoolDemo;
let currentRole = 'teacher';
let currentLessonId = null;

function init() {
  if (!data) {
    appElement.innerHTML = '<h2>Ошибка: данные fixtures.js не загружены.</h2>';
    return;
  }
  render();
}

roleSwitcher.addEventListener('change', (e) => {
  currentRole = e.target.value;
  currentLessonId = null;
  render();
});

function render() {
  if (currentRole === 'teacher') {
    renderTeacherView();
  } else {
    renderStudentView(currentRole);
  }
}

function renderTeacherView() {
  let html = `<h2>Панель преподавателя</h2>
              <p style="color:#666; margin-bottom:20px;">Статус учеников и их прогресс</p>
              <table class="teacher-dashboard">
                <thead>
                  <tr>
                    <th>Ученик</th>
                    <th>Доступ</th>
                    <th>Прогресс</th>
                  </tr>
                </thead>
                <tbody>`;

  data.students.forEach(student => {
    let accessText = '';
    let accessClass = '';
    if (student.access === 'active') { accessText = 'Активен'; accessClass = 'status-active'; }
    else if (student.access === 'none') { accessText = 'Не выдан'; accessClass = 'status-none'; }
    else if (student.access === 'expired') { accessText = 'Истек'; accessClass = 'status-expired'; }

    let progressHtml = '<span style="color:#999">Не начинал</span>';
    
    data.lessons.forEach(lesson => {
      const savedTime = localStorage.getItem(`progress_${student.id}_${lesson.id}`);
      if (savedTime && savedTime > 0) {
        const timeFormatted = Math.floor(savedTime);
        progressHtml = `<b>«${lesson.title}»</b><br><span class="progress-text">${timeFormatted} сек.</span>`;
      }
    });

    html += `
      <tr>
        <td><strong>${student.name}</strong></td>
        <td><span class="status-badge ${accessClass}">${accessText}</span></td>
        <td>${progressHtml}</td>
      </tr>
    `;
  });

  html += `</tbody></table>`;
  appElement.innerHTML = html;
}

function renderStudentView(studentId) {
  const student = data.students.find(s => s.id === studentId);
  
  if (!currentLessonId) {
    currentLessonId = data.lessons[0].id;
  }
  const lesson = data.lessons.find(l => l.id === currentLessonId);

  let html = `
    <div class="course-title">Курс: ${data.course.title}</div>
    <div class="lesson-list">
  `;

  data.lessons.forEach(l => {
    const isActive = l.id === currentLessonId ? 'active' : '';
    html += `<button class="lesson-btn ${isActive}" onclick="selectLesson('${l.id}')">${l.title}</button>`;
  });

  html += `</div>`;
  html += `<div class="video-wrapper" id="video-container">`;
  
  if (student.access !== 'active') {
    const errorMsg = student.access === 'none' ? 'Доступ к курсу не выдан.' : 'Срок доступа к курсу истек.';
    html += `
      <div class="access-blocked">
        <h3>🔒 Урок недоступен</h3>
        <p>${errorMsg}</p>
        <p>Обратитесь к преподавателю для получения доступа.</p>
      </div>
    `;
  } else {
    html += `<video id="lesson-video" controls playsinline preload="metadata"></video>`;
  }

  html += `</div>`;
  appElement.innerHTML = html;

  if (student.access === 'active') {
    setupVideo(student, lesson);
  }
}

window.selectLesson = function(lessonId) {
  currentLessonId = lessonId;
  render();
};

function setupVideo(student, lesson) {
  const video = document.getElementById('lesson-video');
  if (!video) return;

  video.src = lesson.video;
  const storageKey = `progress_${student.id}_${lesson.id}`;

  video.addEventListener('loadedmetadata', () => {
    const savedTime = localStorage.getItem(storageKey);
    if (savedTime && savedTime > 0 && savedTime < video.duration) {
      video.currentTime = parseFloat(savedTime);
    }
  });

  video.addEventListener('timeupdate', () => {
    if (!video.paused) {
      localStorage.setItem(storageKey, video.currentTime);
    }
  });
}

function seedInitialProgress() {
  if (!data.progress) return;
  
  data.progress.forEach(p => {
    const storageKey = `progress_${p.studentId}_${p.lessonId}`;
    if (localStorage.getItem(storageKey) === null) {
      localStorage.setItem(storageKey, p.positionSeconds);
    }
  });
}

seedInitialProgress();
init();