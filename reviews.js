 (function() {
      const authRequiredBlock = document.getElementById('authRequiredBlock');
      const mainReviewsBlock = document.getElementById('mainReviewsBlock');
      const formAlert = document.getElementById('formAlert');
      const reviewForm = document.getElementById('reviewForm');
      const restaurantSelect = document.getElementById('restaurantSelect');
      const reviewText = document.getElementById('reviewText');
      const reviewsList = document.getElementById('reviewsList');
      const starsInput = document.getElementById('starsInput');
      const tabAll = document.getElementById('tabAll');
      const tabMine = document.getElementById('tabMine');

      let selectedRating = 5;
      let currentView = 'all';

      const DEMO_REVIEWS = [
        {
          id: 'demo1',
          email: 'm.ivanova@example.com',
          name: 'Мария Иванова',
          restaurant: 'Терраса',
          text: 'Великолепный вечер! Паста с трюфелем — просто божественна. Персонал очень внимательный.',
          rating: 5,
          date: '12 мая',
          createdAt: '2026-05-12T18:30:00.000Z'
        },
        {
          id: 'demo2',
          email: 'a.petrov@example.com',
          name: 'Алексей Петров',
          restaurant: 'Мидзу',
          text: 'Свежайшие суши, отличная атмосфера. Чуть долго ждали счёт, но в целом очень достойно.',
          rating: 4,
          date: '10 мая',
          createdAt: '2026-05-10T20:00:00.000Z'
        },
        {
          id: 'demo3',
          email: 'e.sidorova@example.com',
          name: 'Елена Сидорова',
          restaurant: 'Генацвале',
          text: 'Настоящая грузинская кухня! Хачапури по-аджарски — объедение. Обязательно вернёмся.',
          rating: 5,
          date: '8 мая',
          createdAt: '2026-05-08T19:15:00.000Z'
        },
        {
          id: 'demo4',
          email: 'd.kozlov@example.com',
          name: 'Дмитрий Козлов',
          restaurant: 'Усадьба',
          text: 'Уютно, по-домашнему. Борщ как у бабушки. Порции большие, цены приятные.',
          rating: 5,
          date: '5 мая',
          createdAt: '2026-05-05T14:00:00.000Z'
        },
        {
          id: 'demo5',
          email: 'o.smirnova@example.com',
          name: 'Ольга Смирнова',
          restaurant: 'Остерия',
          text: 'Неплохое место, но в пятницу вечером очень шумно. Паста вкусная, вино хорошее.',
          rating: 3,
          date: '3 мая',
          createdAt: '2026-05-03T21:00:00.000Z'
        }
      ];

      function getUsers() {
        const data = localStorage.getItem('stol_users');
        return data ? JSON.parse(data) : [];
      }

      function saveUsers(users) {
        localStorage.setItem('stol_users', JSON.stringify(users));
      }

      function getSession() {
        const s = localStorage.getItem('stol_session');
        if (!s) return null;
        try { return JSON.parse(s); } catch (e) { return null; }
      }

      function getCurrentUser() {
        const session = getSession();
        if (!session || !session.email) return null;
        const users = getUsers();
        return users.find(u => u.email.toLowerCase() === session.email.toLowerCase()) || null;
      }

      function getAllReviews() {
        const data = localStorage.getItem('stol_all_reviews');
        if (!data) {
          localStorage.setItem('stol_all_reviews', JSON.stringify(DEMO_REVIEWS));
          return [...DEMO_REVIEWS];
        }
        try {
          return JSON.parse(data);
        } catch (e) {
          return [];
        }
      }

      function saveAllReviews(reviews) {
        localStorage.setItem('stol_all_reviews', JSON.stringify(reviews));
      }

      function checkAuth() {
        const user = getCurrentUser();
        if (!user) {
          authRequiredBlock.classList.remove('hidden');
          mainReviewsBlock.classList.add('hidden');
          return null;
        }
        authRequiredBlock.classList.add('hidden');
        mainReviewsBlock.classList.remove('hidden');
        return user;
      }

      function updateStars(value) {
        starsInput.querySelectorAll('span').forEach(star => {
          const starVal = parseInt(star.dataset.value, 10);
          star.classList.toggle('active', starVal <= value);
        });
      }

      starsInput.addEventListener('click', (e) => {
        const star = e.target.closest('span');
        if (!star) return;
        selectedRating = parseInt(star.dataset.value, 10);
        updateStars(selectedRating);
      });

      starsInput.addEventListener('mouseenter', (e) => {
        const star = e.target.closest('span');
        if (!star) return;
        const hoverValue = parseInt(star.dataset.value, 10);
        starsInput.querySelectorAll('span').forEach(s => {
          const v = parseInt(s.dataset.value, 10);
          s.classList.toggle('active', v <= hoverValue);
        });
      }, true);

      starsInput.addEventListener('mouseleave', () => {
        updateStars(selectedRating);
      });

      function renderReviews() {
        const user = getCurrentUser();
        const all = getAllReviews();
        
        let list = [...all].sort((a, b) => {
          const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return db - da;
        });

        if (currentView === 'mine') {
          if (!user) {
            reviewsList.innerHTML = `<div class="empty-state">Войдите, чтобы увидеть свои отзывы.</div>`;
            return;
          }
          const userEmail = user.email.toLowerCase();
          list = list.filter(r => (r.email || '').toLowerCase() === userEmail);
        }

        if (list.length === 0) {
          reviewsList.innerHTML = `
            <div class="empty-state">
              ${currentView === 'mine' 
                ? 'У вас пока нет отзывов. Оставьте первый с помощью формы выше.' 
                : 'Пока никто не оставил отзывов. Будьте первым!'}
            </div>
          `;
          return;
        }

        const userEmail = user ? user.email.toLowerCase() : '';

        reviewsList.innerHTML = list.map(r => {
  const isMine = (r.email || '').toLowerCase() === userEmail;
  const replyHtml = r.adminReply
    ? `<div class="user-review-reply">
         <div class="user-review-reply-label">Ответ ресторана</div>
         ${r.adminReply}
       </div>`
    : '';
  return `
    <div class="review-item" data-id="${r.id}">
      ${isMine ? `<button class="btn-delete" data-id="${r.id}" title="Удалить отзыв">×</button>` : ''}
      <div class="review-header">
        <strong>${r.restaurant}</strong>
        <span>${r.date || 'недавно'}</span>
      </div>
      <div class="review-author">
        Автор: <strong>${isMine ? 'Вы' : (r.name || 'Гость')}</strong>
      </div>
      <div class="review-text">«${r.text}»</div>
      <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
      ${replyHtml}
    </div>
  `;
}).join('');

        reviewsList.querySelectorAll('.btn-delete').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.id;
            deleteReview(id);
          });
        });
      }

      function deleteReview(id) {
        const user = getCurrentUser();
        if (!user) return;

        const all = getAllReviews();
        const review = all.find(r => r.id === id);
        if (!review) return;

        if ((review.email || '').toLowerCase() !== user.email.toLowerCase()) {
          alert('Вы можете удалять только свои отзывы.');
          return;
        }

        const confirmed = confirm('Удалить этот отзыв?');
        if (!confirmed) return;

        const filtered = all.filter(r => r.id !== id);
        saveAllReviews(filtered);
        renderReviews();
      }

      reviewForm.addEventListener('submit', (e) => {
        e.preventDefault();
        formAlert.className = 'alert';

        const restaurant = restaurantSelect.value;
        const text = reviewText.value.trim();

        if (!restaurant) {
          formAlert.textContent = 'Выберите ресторан.';
          formAlert.className = 'alert error';
          return;
        }

        if (!text || text.length < 5) {
          formAlert.textContent = 'Напишите отзыв (минимум 5 символов).';
          formAlert.className = 'alert error';
          return;
        }

        const user = getCurrentUser();
        if (!user) {
          formAlert.textContent = 'Сессия истекла. Войдите заново.';
          formAlert.className = 'alert error';
          setTimeout(() => window.location.href = 'profile.html', 1500);
          return;
        }

        const now = new Date();
        const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
        const dateStr = `${now.getDate()} ${months[now.getMonth()]}`;

        const newReview = {
          id: 'rev_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
          email: user.email,
          name: user.name,
          restaurant,
          text,
          rating: selectedRating,
          date: dateStr,
          createdAt: now.toISOString()
        };

        const all = getAllReviews();
        all.push(newReview);
        saveAllReviews(all);

        const users = getUsers();
        const userIndex = users.findIndex(u => u.email.toLowerCase() === user.email.toLowerCase());
        if (userIndex !== -1) {
          if (!users[userIndex].reviews) users[userIndex].reviews = [];
          users[userIndex].reviews.push({
            restaurant,
            text,
            rating: selectedRating,
            date: dateStr,
            createdAt: now.toISOString()
          });
          saveUsers(users);
        }

        reviewForm.reset();
        selectedRating = 5;
        updateStars(5);

        formAlert.textContent = 'Отзыв опубликован!';
        formAlert.className = 'alert success';

        currentView = 'mine';
        updateTabs();
        renderReviews();

        setTimeout(() => {
          formAlert.className = 'alert';
        }, 2500);
      });

      function updateTabs() {
        if (currentView === 'all') {
          tabAll.classList.add('active');
          tabMine.classList.remove('active');
        } else {
          tabMine.classList.add('active');
          tabAll.classList.remove('active');
        }
      }

      tabAll.addEventListener('click', () => {
        currentView = 'all';
        updateTabs();
        renderReviews();
      });

      tabMine.addEventListener('click', () => {
        currentView = 'mine';
        updateTabs();
        renderReviews();
      });

      const user = checkAuth();
      if (user) {
        updateStars(5);
        renderReviews();
      }
    })();