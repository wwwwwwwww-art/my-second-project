  (function() {
      const authScreen = document.getElementById('authScreen');
      const profileScreen = document.getElementById('profileScreen');
      const authTitle = document.getElementById('authTitle');
      const authSubtitle = document.getElementById('authSubtitle');
      const tabLogin = document.getElementById('tabLogin');
      const tabRegister = document.getElementById('tabRegister');
      const nameGroup = document.getElementById('nameGroup');
      const regNameInput = document.getElementById('regName');
      const authEmail = document.getElementById('authEmail');
      const authPass = document.getElementById('authPass');
      const submitBtn = document.getElementById('submitBtn');
      const authForm = document.getElementById('authForm');
      const formAlert = document.getElementById('formAlert');
      
      const nameError = document.getElementById('nameError');
      const emailError = document.getElementById('emailError');
      const passError = document.getElementById('passError');
      const emailGroup = document.getElementById('emailGroup');
      const passGroup = document.getElementById('passGroup');

      const profileName = document.getElementById('profileName');
      const profileEmail = document.getElementById('profileEmail');
      const profileInitial = document.getElementById('profileInitial');
      const settingsName = document.getElementById('settingsName');
      const settingsEmail = document.getElementById('settingsEmail');
      const logoutBtn = document.getElementById('logoutBtn');
      const statBookings = document.getElementById('statBookings');
      const statReviews = document.getElementById('statReviews');
      const bookingsList = document.getElementById('bookingsList');
      const reviewsList = document.getElementById('reviewsList');

      let isLoginMode = true;

      function validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
      }

      function clearErrors() {
        emailGroup.classList.remove('invalid');
        passGroup.classList.remove('invalid');
        nameGroup.classList.remove('invalid');
        formAlert.className = 'form-alert';
        formAlert.textContent = '';
      }

      function showFormError(msg) {
        formAlert.textContent = msg;
        formAlert.className = 'form-alert error';
      }

      function showFormSuccess(msg) {
        formAlert.textContent = msg;
        formAlert.className = 'form-alert success';
      }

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

      function saveSession(email) {
        localStorage.setItem('stol_session', JSON.stringify({ email }));
      }

      function clearSession() {
        localStorage.removeItem('stol_session');
      }

      function setMode(loginMode) {
        isLoginMode = loginMode;
        clearErrors();
        
        if (isLoginMode) {
          tabLogin.classList.add('active');
          tabRegister.classList.remove('active');
          authTitle.textContent = 'С возвращением';
          authSubtitle.textContent = 'Войдите, чтобы управлять бронированиями';
          submitBtn.textContent = 'Войти';
          nameGroup.classList.add('hidden');
        } else {
          tabRegister.classList.add('active');
          tabLogin.classList.remove('active');
          authTitle.textContent = 'Создать аккаунт';
          authSubtitle.textContent = 'Зарегистрируйтесь, чтобы бронировать столики';
          submitBtn.textContent = 'Зарегистрироваться';
          nameGroup.classList.remove('hidden');
        }
      }

      tabLogin.addEventListener('click', () => setMode(true));
      tabRegister.addEventListener('click', () => setMode(false));

      authForm.addEventListener('submit', (e) => {
        e.preventDefault();
        clearErrors();

        const email = authEmail.value.trim();
        const pass = authPass.value.trim();

        if (!validateEmail(email)) {
          emailGroup.classList.add('invalid');
          emailError.textContent = 'Введите корректный email';
          return;
        }

        if (pass.length < 6) {
          passGroup.classList.add('invalid');
          passError.textContent = 'Пароль должен быть не менее 6 символов';
          return;
        }

        const users = getUsers();

        if (isLoginMode) {
          const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

          if (!user) {
            showFormError('Пользователь с таким email не найден. Зарегистрируйтесь.');
            return;
          }

          if (user.password !== pass) {
            passGroup.classList.add('invalid');
            passError.textContent = 'Неверный пароль';
            return;
          }

          saveSession(user.email);
          showProfile(user);

        } else {
          const name = regNameInput.value.trim();

          if (!name) {
            nameGroup.classList.add('invalid');
            nameError.textContent = 'Введите имя';
            return;
          }

          if (name.length < 2) {
            nameGroup.classList.add('invalid');
            nameError.textContent = 'Имя должно быть не менее 2 символов';
            return;
          }

          if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
            showFormError('Пользователь с таким email уже существует. Войдите.');
            return;
          }

          const newUser = {
            name,
            email,
            password: pass,
            bookings: [],
            reviews: []
          };
          users.push(newUser);
          saveUsers(users);

          saveSession(email);
          showFormSuccess('Аккаунт создан! Перенаправляем...');
          
          setTimeout(() => {
            showProfile(newUser);
          }, 800);
        }
      });

      function showProfile(user) {
        profileInitial.textContent = user.name.charAt(0).toUpperCase();
        profileName.textContent = user.name;
        profileEmail.textContent = `${user.email} `;
        settingsName.textContent = user.name;
        settingsEmail.textContent = user.email;

        const bookingsCount = (user.bookings || []).length;
        const reviewsCount = (user.reviews || []).length;
        statBookings.textContent = bookingsCount;
        statReviews.textContent = reviewsCount;

        if (!user.bookings || user.bookings.length === 0) {
          bookingsList.innerHTML = `
            <div class="empty-state">
              У вас пока нет бронирований.<br>
              <a href="index.html#restaurantsGrid">Найти столик →</a>
            </div>
          `;
        } else {
          bookingsList.innerHTML = user.bookings.map(b => `
            <div class="booking-item">
              <div class="booking-info">
                <h3>${b.restaurant}</h3>
                <p>${b.cuisine || ''}</p>
                <span class="booking-date">${b.date} · ${b.time} · ${b.guests || 'Столик'}</span>
              </div>
              <span class="status-badge ${b.status === 'cancelled' ? 'cancelled' : 'active'}">
                ${b.status === 'cancelled' ? 'Отменено' : 'Подтверждено'}
              </span>
            </div>
          `).join('');
        }

        if (!user.reviews || user.reviews.length === 0) {
          reviewsList.innerHTML = `
            <div class="empty-state">
              Вы ещё не оставили ни одного отзыва.<br>
              После визита поделитесь впечатлениями.
            </div>
          `;
        } else {
          reviewsList.innerHTML = user.reviews.map(r => `
            <div class="my-review">
              <div class="my-review-header">
                <strong>${r.restaurant}</strong>
                <span>${r.date || 'недавно'}</span>
              </div>
              <div class="my-review-text">«${r.text}»</div>
              <div class="my-review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
            </div>
          `).join('');
        }

        authScreen.classList.add('hidden');
        profileScreen.classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      logoutBtn.addEventListener('click', () => {
        clearSession();
        profileScreen.classList.add('hidden');
        authScreen.classList.remove('hidden');
        authForm.reset();
        clearErrors();
        setMode(true);
      });

      setMode(true);

      const session = getSession();
      if (session && session.email) {
        const users = getUsers();
        const user = users.find(u => u.email.toLowerCase() === session.email.toLowerCase());
        if (user) {
          showProfile(user);
        }
      }
    })();