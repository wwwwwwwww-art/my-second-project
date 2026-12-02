(function() {
  const ADMIN_PASSWORD = 'admin123';

  const loginBlock = document.getElementById('loginBlock');
  const adminBlock = document.getElementById('adminBlock');
  const adminPass = document.getElementById('adminPass');
  const loginBtn = document.getElementById('loginBtn');
  const loginAlert = document.getElementById('loginAlert');
  const logoutAdmin = document.getElementById('logoutAdmin');

  const tabs = document.querySelectorAll('.admin-tab');
  const sections = {
    users: document.getElementById('section-users'),
    bookings: document.getElementById('section-bookings'),
    reviews: document.getElementById('section-reviews'),
    tickets: document.getElementById('section-tickets')
  };

  // ----- Работа с данными -----
  function getUsers() {
    const data = localStorage.getItem('stol_users');
    return data ? JSON.parse(data) : [];
  }

  function saveUsers(users) {
    localStorage.setItem('stol_users', JSON.stringify(users));
  }

  function getAllReviews() {
    const data = localStorage.getItem('stol_all_reviews');
    return data ? JSON.parse(data) : [];
  }

  function saveAllReviews(reviews) {
    localStorage.setItem('stol_all_reviews', JSON.stringify(reviews));
  }

  function getTickets() {
    const data = localStorage.getItem('stol_support_tickets');
    return data ? JSON.parse(data) : [];
  }

  function formatDate(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${dd}.${mm}.${yyyy}`;
    } catch (e) {
      return '—';
    }
  }

  // ----- Пользователи -----
  function renderUsers() {
    const users = getUsers();
    const tbody = document.getElementById('usersTbody');
    const empty = document.getElementById('usersEmpty');

    if (users.length === 0) {
      tbody.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    tbody.innerHTML = users.map(u => `
      <tr>
        <td>${u.name || '—'}</td>
        <td>${u.email || '—'}</td>
        <td>${(u.bookings || []).length}</td>
        <td>${(u.reviews || []).length}</td>
      </tr>
    `).join('');
  }

  // ----- Бронирования -----
  function renderBookings() {
    const users = getUsers();
    const tbody = document.getElementById('bookingsTbody');
    const empty = document.getElementById('bookingsEmpty');

    const allBookings = [];
    users.forEach((u, userIdx) => {
      (u.bookings || []).forEach((b, bookingIdx) => {
        allBookings.push({
          ...b,
          userName: u.name,
          userEmail: u.email,
          userIndex: userIdx,
          bookingIndex: bookingIdx
        });
      });
    });

    if (allBookings.length === 0) {
      tbody.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    allBookings.sort((a, b) => {
      const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return db - da;
    });

    tbody.innerHTML = allBookings.map(b => {
      const wishesText = (b.wishes && b.wishes.length) ? b.wishes.join(', ') : '—';
      const tableText = b.table ? `№${b.table}` : '—';

      let statusBadge;
      if (b.status === 'cancelled') {
        statusBadge = '<span class="badge cancelled">Отменено</span>';
      } else if (b.status === 'active') {
        statusBadge = '<span class="badge active">Подтверждено</span>';
      } else {
        statusBadge = '<span class="badge pending">Ожидает</span>';
      }

      let actions = '';
      if (b.status === 'pending') {
        actions = `
          <button class="btn-confirm-booking" data-user="${b.userIndex}" data-booking="${b.bookingIndex}">Подтвердить</button>
          <button class="btn-cancel-booking" data-user="${b.userIndex}" data-booking="${b.bookingIndex}">Отклонить</button>
        `;
      } else if (b.status === 'active') {
        actions = `
          <button class="btn-cancel-booking" data-user="${b.userIndex}" data-booking="${b.bookingIndex}">Отменить</button>
        `;
      } else {
        actions = '—';
      }

      return `
        <tr>
          <td>${b.userName || '—'}<br><small style="color:#6b5a4e">${b.userEmail || ''}</small></td>
          <td>${b.restaurant || '—'}</td>
          <td>${b.date || '—'}</td>
          <td>${b.time || '—'}</td>
          <td>${b.guests || '—'}</td>
          <td>${tableText}</td>
          <td style="max-width:200px;">${wishesText}</td>
          <td>${statusBadge}</td>
          <td><div class="booking-actions">${actions}</div></td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('.btn-confirm-booking').forEach(btn => {
      btn.addEventListener('click', () => {
        const userIdx = parseInt(btn.dataset.user, 10);
        const bookingIdx = parseInt(btn.dataset.booking, 10);
        updateBookingStatus(userIdx, bookingIdx, 'active');
      });
    });

    tbody.querySelectorAll('.btn-cancel-booking').forEach(btn => {
      btn.addEventListener('click', () => {
        const userIdx = parseInt(btn.dataset.user, 10);
        const bookingIdx = parseInt(btn.dataset.booking, 10);
        updateBookingStatus(userIdx, bookingIdx, 'cancelled');
      });
    });
  }

  function updateBookingStatus(userIdx, bookingIdx, newStatus) {
    const users = getUsers();
    if (!users[userIdx] || !users[userIdx].bookings || !users[userIdx].bookings[bookingIdx]) return;

    users[userIdx].bookings[bookingIdx].status = newStatus;
    saveUsers(users);

    renderBookings();
  }

  // ----- Отзывы (с ответами админа) -----
  function renderReviews() {
    const reviews = getAllReviews();
    const tbody = document.getElementById('reviewsTbody');
    const empty = document.getElementById('reviewsEmpty');

    if (reviews.length === 0) {
      tbody.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    // Сортируем по дате создания, новые сверху
    const sorted = [...reviews].sort((a, b) => {
      const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return db - da;
    });

    tbody.innerHTML = sorted.map((r, idx) => {
      const originalIndex = reviews.indexOf(r);

      let replyHtml = '';
      if (r.adminReply) {
        replyHtml = `
          <div class="admin-reply-text">
            <div class="admin-reply-label">Ответ администратора</div>
            ${r.adminReply}
          </div>
        `;
      }

      return `
        <tr data-review-index="${originalIndex}">
          <td>${r.name || 'Гость'}<br><small style="color:#6b5a4e">${r.email || ''}</small></td>
          <td>${r.restaurant || '—'}</td>
          <td class="stars">${'★'.repeat(r.rating || 0)}${'☆'.repeat(5 - (r.rating || 0))}</td>
          <td style="max-width:260px;">${r.text || '—'}</td>
          <td>${r.date || '—'}</td>
          <td style="min-width:240px;">
            ${replyHtml}
            <button class="admin-reply-btn" data-index="${originalIndex}">
              ${r.adminReply ? 'Изменить ответ' : 'Ответить'}
            </button>
            <div class="admin-reply-form-wrap" data-index="${originalIndex}"></div>
          </td>
        </tr>
      `;
    }).join('');

    // Обработчики кнопок "Ответить"
    tbody.querySelectorAll('.admin-reply-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.index, 10);
        openReplyForm(idx, tbody);
      });
    });
  }

  function openReplyForm(reviewIndex, tbody) {
    const reviews = getAllReviews();
    const review = reviews[reviewIndex];
    if (!review) return;

    const row = tbody.querySelector(`tr[data-review-index="${reviewIndex}"]`);
    if (!row) return;

    const wrap = row.querySelector(`.admin-reply-form-wrap[data-index="${reviewIndex}"]`);
    if (!wrap) return;

    // Если форма уже открыта — не дублируем
    if (wrap.querySelector('.admin-reply-form')) return;

    wrap.innerHTML = `
      <div class="admin-reply-form">
        <textarea placeholder="Ваш ответ...">${review.adminReply || ''}</textarea>
        <div class="admin-reply-form-actions">
          <button class="admin-reply-save">Сохранить</button>
          <button class="admin-reply-cancel">Отмена</button>
        </div>
      </div>
    `;

    const textarea = wrap.querySelector('textarea');
    const saveBtn = wrap.querySelector('.admin-reply-save');
    const cancelBtn = wrap.querySelector('.admin-reply-cancel');

    saveBtn.addEventListener('click', () => {
      const text = textarea.value.trim();
      if (!text) {
        alert('Введите текст ответа.');
        return;
      }

      const all = getAllReviews();
      if (!all[reviewIndex]) return;

      all[reviewIndex].adminReply = text;
      all[reviewIndex].adminReplyDate = new Date().toISOString();
      saveAllReviews(all);

      // Синхронизируем с массивом reviews у пользователя (если есть)
      const users = getUsers();
      users.forEach(u => {
        if (u.reviews && Array.isArray(u.reviews)) {
          u.reviews.forEach(ur => {
            if (ur.createdAt && all[reviewIndex].createdAt && ur.createdAt === all[reviewIndex].createdAt) {
              ur.adminReply = text;
              ur.adminReplyDate = all[reviewIndex].adminReplyDate;
            }
          });
        }
      });
      saveUsers(users);

      renderReviews();
    });

    cancelBtn.addEventListener('click', () => {
      wrap.innerHTML = '';
    });

    textarea.focus();
  }

  // ----- Заявки -----
  function renderTickets() {
    const tickets = getTickets();
    const tbody = document.getElementById('ticketsTbody');
    const empty = document.getElementById('ticketsEmpty');

    if (tickets.length === 0) {
      tbody.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    tickets.sort((a, b) => {
      const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return db - da;
    });

    tbody.innerHTML = tickets.map(t => `
      <tr>
        <td>${t.name || '—'}</td>
        <td>${t.email || '—'}</td>
        <td>${t.topic || '—'}</td>
        <td style="max-width:280px;">${t.message || '—'}</td>
        <td>${formatDate(t.createdAt)}</td>
        <td><span class="badge new">${t.status === 'new' ? 'Новая' : t.status}</span></td>
      </tr>
    `).join('');
  }

  // ----- Загрузка всех данных -----
  function loadAllData() {
    renderUsers();
    renderBookings();
    renderReviews();
    renderTickets();
  }

  // ----- Табы -----
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      Object.values(sections).forEach(s => s.classList.add('hidden'));
      const target = tab.dataset.tab;
      if (sections[target]) {
        sections[target].classList.remove('hidden');
      }
    });
  });

  // ----- Вход / выход -----
  loginBtn.addEventListener('click', () => {
    const pass = adminPass.value;
    if (pass === ADMIN_PASSWORD) {
      loginBlock.classList.add('hidden');
      adminBlock.classList.remove('hidden');
      loginAlert.className = 'alert';
      loadAllData();
    } else {
      loginAlert.textContent = 'Неверный пароль. Попробуйте снова.';
      loginAlert.className = 'alert error';
    }
  });

  adminPass.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') loginBtn.click();
  });

  logoutAdmin.addEventListener('click', () => {
    adminBlock.classList.add('hidden');
    loginBlock.classList.remove('hidden');
    adminPass.value = '';
    loginAlert.className = 'alert';
  });
})();