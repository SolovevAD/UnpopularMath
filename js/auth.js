let currentUser = JSON.parse(localStorage.getItem('numbers_user') || 'null');

document.addEventListener('DOMContentLoaded', updateAuthUI);

window.addEventListener('firebase-ready', () => {
    const { auth, onAuthStateChanged, db, doc, setDoc, onSnapshot } = window.FB;
    
    onAuthStateChanged(auth, (user) => {
        if (user) {
            currentUser = { 
                email: user.email, 
                name: user.displayName || 'Пользователь', 
                picture: user.photoURL, 
                uid: user.uid,
                isAuthor: false,
                isTrusted: false
            };
            
            onSnapshot(doc(db, "users", user.uid), (docSnap) => {
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    currentUser.isAuthor = data.isAuthor || false;
                    currentUser.isTrusted = data.isTrusted || false;
                } else {
                    setDoc(doc(db, "users", user.uid), {
                        uid: user.uid,
                        name: user.displayName || 'Пользователь',
                        picture: user.photoURL || '',
                        email: user.email,
                        isAuthor: false,
                        isTrusted: false
                    }, { merge: true });
                }
                localStorage.setItem('numbers_user', JSON.stringify(currentUser));
                updateAuthUI();
                if (typeof refreshUI === 'function') refreshUI();
            });
            
        } else {
            currentUser = null;
            localStorage.removeItem('numbers_user');
            if (typeof isModerator !== 'undefined' && isModerator) {
                isModerator = false;
                document.getElementById('mod-panel')?.remove();
            }
            updateAuthUI();
        }
    });
});

function updateAuthUI() {
    const container = document.getElementById('auth-container');
    if (!container) return;

    const defaultAvatar = 'https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg';

    if (currentUser) {
        let adminBtn = '';
        if (typeof ALLOWED_MOD_EMAILS !== 'undefined' && ALLOWED_MOD_EMAILS.includes(currentUser.email)) {
            const isMod = typeof isModerator !== 'undefined' && isModerator;
            const btnColor = isMod ? '#10b981' : '#94a3b8';
            const btnIcon = isMod ? '🛠' : '🔒';
            adminBtn = `<button class="btn-logout" onclick="event.stopPropagation(); toggleModeratorAccess()" style="color: ${btnColor}; font-size: 18px; margin-right: 8px;" title="Панель модератора">${btnIcon}</button>`;
        }
        
        let authorBtn = '';
        if (currentUser.isAuthor || (typeof isModerator !== 'undefined' && isModerator)) {
            authorBtn = `<button class="btn-logout" onclick="event.stopPropagation(); switchPage('author')" style="color: #3b82f6; font-size: 18px; margin-right: 8px;" title="Панель автора">✍️</button>`;
        }

        let trustedBadge = currentUser.isTrusted ? `<span title="Доверенный пользователь" style="font-size: 16px; margin-right: 5px;">✅</span>` : '';

        container.innerHTML = `
            <div class="user-profile" onclick="switchPage('profile')" title="Мой профиль">
                ${trustedBadge}
                ${authorBtn}
                ${adminBtn}
                <img src="${currentUser.picture || defaultAvatar}" alt="Avatar" class="user-avatar" onerror="this.src='${defaultAvatar}'">
                <button class="btn-logout" onclick="event.stopPropagation(); logout()" title="Выйти">✕</button>
            </div>`;
    } else {
        container.innerHTML = `<button class="btn-login" onclick="loginWithGoogle()"><img src="${defaultAvatar}" style="width: 18px; height: 18px;"> Войти</button>`;
    }
}

async function loginWithGoogle() {
    if (!window.FB) return;
    const { auth, signInWithPopup, provider } = window.FB;
    try { await signInWithPopup(auth, provider); } catch (e) { console.error(e); }
}

function logout() {
    if (!window.FB) return;
    const { auth, signOut } = window.FB;
    signOut(auth);
}