// ---------- DATA RESEP DEFAULT (gambar teks) ----------
const placeholderImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23d8b48c'/%3E%3Ctext x='50' y='55' font-size='14' text-anchor='middle' fill='%235c3e2b'%3E🍽️%3C/text%3E%3C/svg%3E";

const defaultRecipes = [
  { id: 1, name: "Rendang", region: "Sumatera Barat", description: "Daging sapi dimasak santan & rempah hingga kering.", time: "180 menit", difficulty: "Menengah", category: "Daging", ingredients: ["500g daging sapi","1 liter santan","Bumbu halus","Daun jeruk, serai"], steps: ["Tumis bumbu","Masukkan daging, santan","Masak hingga kering"], image: "rendang.jpg", userId: "system" },
  { id: 2, name: "Nasi Goreng", region: "Nasional", description: "Nasi goreng pedas manis, favorit.", time: "20 menit", difficulty: "Mudah", category: "Nasi", ingredients: ["Nasi","Bawang","Kecap","Telur"], steps: ["Tumis bumbu","Masukkan nasi","Sajikan"], image: "nasigoreng.jpg", userId: "system" },
  { id: 3, name: "Sate Ayam", region: "Jawa", description: "Sate ayam bumbu kacang.", time: "30 menit", difficulty: "Mudah", category: "Ayam", ingredients: ["500g ayam","Tusuk sate","Bumbu kacang"], steps: ["Tusuk ayam","Bakar","Sajikan"], image: "sate.jpg", userId: "system" },
];

const API_BASE_URL = "http://localhost:8080/api";
const categoriesList = ["Daging", "Ayam", "Ikan/Seafood", "Sayur", "Nasi", "Jajanan"];

// ---------- STORAGE ----------
let users = [];
let currentUser = null;
let authToken = null;
let backendRecipes = [];
let userRecipes = [];
let favorites = new Set();
let ratingsData = {};
let backendCategories = [];
let backendIngredients = [];

function apiRequest(path, options = {}) {
  const headers = options.headers ? { ...options.headers } : {};
  if (!(options.body instanceof FormData) && !headers["Content-Type"] && !headers["content-type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  return fetch(`${API_BASE_URL}${path}`, { ...options, headers });
}

async function fetchBackendCategories() {
  if (!authToken) return;
  try {
    const response = await apiRequest('/categories');
    if (!response.ok) {
      console.error('Failed to load categories', response.status);
      return;
    }
    const data = await response.json();
    backendCategories = Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error loading categories', error);
  }
}

async function fetchBackendIngredients() {
  if (!authToken) return;
  try {
    const response = await apiRequest('/ingredients');
    if (!response.ok) {
      console.error('Failed to load ingredients', response.status);
      return;
    }
    const data = await response.json();
    backendIngredients = Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error loading ingredients', error);
  }
}

function normalizeBackendRecipe(recipe) {
  const steps = recipe.steps ? recipe.steps.split('\n').map(s => s.trim()).filter(Boolean) : [];
  const ingredients = Array.isArray(recipe.recipeIngredients)
    ? recipe.recipeIngredients.map(ri => {
        const name = ri.ingredient?.name || 'Bahan';
        const qty = ri.quantity || '';
        return qty ? `${qty} ${name}` : name;
      })
    : [];

  return {
    id: recipe.id,
    name: recipe.title || 'Resep Backend',
    region: 'Indonesia',
    description: recipe.title ? `Resep ${recipe.title}` : 'Resep yang disimpan di backend',
    time: '45 menit',
    difficulty: 'Menengah',
    category: recipe.category?.name || 'Umum',
    ingredients,
    steps,
    image: placeholderImage,
    userId: recipe.user?.username || 'backend'
  };
}

async function fetchBackendRecipes() {
  if (!authToken) return;
  try {
    const response = await apiRequest('/recipes');
    if (!response.ok) {
      console.error('Failed to load backend recipes', response.status);
      return;
    }
    const data = await response.json();
    backendRecipes = Array.isArray(data) ? data.map(normalizeBackendRecipe) : [];
  } catch (error) {
    console.error('Error loading backend recipes', error);
  }
}


function seedAdmin() {
  if (!users.find(u => u.email === "admin@rasa.com")) {
    users.push({ username: "AdminNusantara", email: "admin@rasa.com", password: "admin1234", role: "admin" });
    saveUsers();
  }
}

function loadAllData() {
  const storedAuth = localStorage.getItem("nusantara_auth");
  if (storedAuth) {
    const session = JSON.parse(storedAuth);
    authToken = session.token;
    currentUser = { username: session.username, email: session.email, role: session.username === 'admin' ? 'admin' : 'user' };
  }

  const storedUsers = localStorage.getItem("nusantara_users");
  users = storedUsers ? JSON.parse(storedUsers) : [];
  seedAdmin();
  const storedUserRecipes = localStorage.getItem("nusantara_userRecipes");
  userRecipes = storedUserRecipes ? JSON.parse(storedUserRecipes) : [];
  const storedRatings = localStorage.getItem("nusantara_ratings");
  ratingsData = storedRatings ? JSON.parse(storedRatings) : {};

  if (currentUser) {
    const favKey = `fav_${currentUser.email}`;
    const storedFav = localStorage.getItem(favKey);
    favorites = storedFav ? new Set(JSON.parse(storedFav)) : new Set();
  } else {
    favorites = new Set();
  }
}

function saveUsers() { localStorage.setItem("nusantara_users", JSON.stringify(users)); }
function saveUserRecipes() { localStorage.setItem("nusantara_userRecipes", JSON.stringify(userRecipes)); }
function saveRatings() { localStorage.setItem("nusantara_ratings", JSON.stringify(ratingsData)); }
function saveSession() {
  if (currentUser && authToken) {
    localStorage.setItem("nusantara_auth", JSON.stringify({ username: currentUser.username, email: currentUser.email, token: authToken }));
  } else {
    localStorage.removeItem("nusantara_auth");
  }
}
function saveFavorites() { if (currentUser) localStorage.setItem(`fav_${currentUser.email}`, JSON.stringify([...favorites])); }

function getAllRecipes() { return backendRecipes.length ? backendRecipes : [...defaultRecipes, ...userRecipes.filter(r => r.userId !== "system")]; }
function getUserUploadedRecipes() { return currentUser ? userRecipes.filter(r => r.userId === currentUser.email) : []; }

// ----- Rating & Comments (dengan update rating tanpa komentar) -----
function updateAverageRating(recipeId) {
  const rid = recipeId.toString();
  if(ratingsData[rid] && ratingsData[rid].comments.length) {
    const sum = ratingsData[rid].comments.reduce((a,c) => a + c.rating, 0);
    ratingsData[rid].avgRating = sum / ratingsData[rid].comments.length;
  } else if(ratingsData[rid]) ratingsData[rid].avgRating = 0;
  else ratingsData[rid] = { comments: [], avgRating: 0 };
  saveRatings();
}

// Fungsi untuk menambah atau memperbarui rating/komentar user
function addOrUpdateComment(recipeId, userName, commentText, ratingValue, userId) {
  const rid = recipeId.toString();
  if(!ratingsData[rid]) ratingsData[rid] = { comments: [], avgRating: 0 };
  
  // Cari apakah user sudah pernah berkomentar
  const existingIndex = ratingsData[rid].comments.findIndex(c => c.userId === userId);
  const now = new Date().toLocaleString();
  const newComment = {
    name: userName.trim() || "Anonim",
    text: commentText.trim() || "(Tanpa komentar)",
    rating: ratingValue,
    userId: userId,
    date: now
  };
  
  if(existingIndex !== -1) {
    // Update existing
    ratingsData[rid].comments[existingIndex] = newComment;
    showToast('Rating dan komentar diperbarui', 'success');
  } else {
    // Tambah baru
    ratingsData[rid].comments.unshift(newComment);
    showToast('Rating berhasil dikirim', 'success');
  }
  updateAverageRating(recipeId);
  saveRatings();
}

function getRecipeRating(recipeId) { return ratingsData[recipeId.toString()]?.avgRating || 0; }
function getComments(recipeId) { return ratingsData[recipeId.toString()]?.comments || []; }
function getUserRating(recipeId) {
  if(!currentUser) return null;
  const rid = recipeId.toString();
  const userComment = ratingsData[rid]?.comments.find(c => c.userId === currentUser.email);
  return userComment ? userComment.rating : null;
}
function getUserCommentText(recipeId) {
  if(!currentUser) return "";
  const rid = recipeId.toString();
  const userComment = ratingsData[rid]?.comments.find(c => c.userId === currentUser.email);
  return userComment ? userComment.text : "";
}

// Confirm Modal (custom)
function showConfirm(message, onYes, onNo) {
  const modal = document.getElementById('confirmModal');
  document.getElementById('confirmMessage').innerText = message;
  modal.style.display = 'flex';
  const yesBtn = document.getElementById('confirmYesBtn');
  const noBtn = document.getElementById('confirmNoBtn');
  const handleYes = () => { modal.style.display = 'none'; if(onYes) onYes(); cleanup(); };
  const handleNo = () => { modal.style.display = 'none'; if(onNo) onNo(); cleanup(); };
  const cleanup = () => { yesBtn.removeEventListener('click', handleYes); noBtn.removeEventListener('click', handleNo); };
  yesBtn.addEventListener('click', handleYes);
  noBtn.addEventListener('click', handleNo);
  modal.onclick = (e) => { if(e.target === modal) handleNo(); };
}

function deleteCommentWithConfirm(recipeId, commentIndex, userId, element) {
  showConfirm('Hapus komentar ini?', () => {
    const rid = recipeId.toString();
    if(ratingsData[rid] && ratingsData[rid].comments[commentIndex]) {
      const comment = ratingsData[rid].comments[commentIndex];
      if(currentUser && (currentUser.role === 'admin' || comment.userId === currentUser.email)) {
        if(element) {
          element.style.transition = 'opacity 0.2s';
          element.style.opacity = '0';
          setTimeout(() => {
            ratingsData[rid].comments.splice(commentIndex, 1);
            updateAverageRating(recipeId);
            saveRatings();
            showToast('Komentar dihapus', 'success');
            if(currentModalRecipe && currentModalRecipe.id == recipeId) openModal(currentModalRecipe);
            else renderCurrentView();
          }, 150);
        } else {
          ratingsData[rid].comments.splice(commentIndex, 1);
          updateAverageRating(recipeId);
          saveRatings();
          showToast('Komentar dihapus', 'success');
          if(currentModalRecipe && currentModalRecipe.id == recipeId) openModal(currentModalRecipe);
          else renderCurrentView();
        }
      } else showToast('Tidak punya izin', 'error');
    }
  });
}

function deleteRecipeWithConfirm(recipeId) {
  showConfirm('Hapus resep ini secara permanen?', () => {
    const idx = userRecipes.findIndex(r => r.id == recipeId);
    if(idx !== -1) {
      const recipe = userRecipes[idx];
      if(currentUser && (currentUser.role === 'admin' || recipe.userId === currentUser.email)) {
        userRecipes.splice(idx, 1);
        saveUserRecipes();
        delete ratingsData[recipeId.toString()];
        saveRatings();
        showToast('Resep dihapus', 'success');
        renderCurrentView();
      } else showToast('Tidak punya izin', 'error');
    }
  });
}

function logoutWithConfirm() {
  showConfirm('Anda yakin ingin logout?', () => {
    currentUser = null;
    favorites.clear();
    saveSession();
    updateUIAfterAuth();
    renderCurrentView();
    showToast('Anda telah logout', 'success');
  });
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.innerText = message;
  toast.style.position = 'fixed';
  toast.style.bottom = '20px';
  toast.style.left = '50%';
  toast.style.transform = 'translateX(-50%)';
  toast.style.backgroundColor = type === 'success' ? '#2e5a2b' : '#a94442';
  toast.style.color = 'white';
  toast.style.padding = '10px 20px';
  toast.style.borderRadius = '40px';
  toast.style.fontSize = '0.9rem';
  toast.style.zIndex = '9999';
  toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
  toast.style.fontWeight = '500';
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}

function isFavorite(id) { return favorites.has(id.toString()); }
function toggleFavorite(id) {
  if(!currentUser) { showToast('Login dulu untuk favorit', 'error'); return false; }
  const idStr = id.toString();
  if(favorites.has(idStr)) favorites.delete(idStr);
  else favorites.add(idStr);
  saveFavorites();
  renderCurrentView();
  return true;
}

async function addNewRecipe(recipeData, imageBase64) {
  if(!currentUser) { showToast('Login untuk menambah resep', 'error'); return false; }
  
  const categoryId = recipeData.categoryId;
  const ingredientIds = recipeData.ingredientIds || [];
  const ingredientQuantities = recipeData.ingredientQuantities || {};
  
  if (!categoryId || ingredientIds.length === 0) {
    showToast('Pilih kategori dan minimal satu bahan', 'error');
    return false;
  }

  try {
    const response = await apiRequest('/recipes', {
      method: 'POST',
      body: JSON.stringify({
        title: recipeData.name,
        steps: recipeData.steps.split('\n').join('\n'),
        categoryId: parseInt(categoryId),
        ingredientIds: ingredientIds.map(id => parseInt(id)),
        ingredientQuantities
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      showToast(errorText || 'Gagal menambah resep', 'error');
      return false;
    }

    showToast('Resep berhasil ditambahkan!', 'success');
    await fetchBackendRecipes();
    renderCurrentView();
    return true;
  } catch (error) {
    console.error('Error adding recipe', error);
    showToast('Terjadi kesalahan: ' + error.message, 'error');
    return false;
  }
}


function renderStars(rating, showNumber=true) {
  let html = '';
  for(let i=1;i<=5;i++) html += (i <= Math.floor(rating)) ? '<i class="fas fa-star"></i>' : '<i class="far fa-star"></i>';
  if(showNumber && rating) html += ` <span style="font-size:0.8rem;">(${rating.toFixed(1)}/5)</span>`;
  return html;
}

function renderRecipes(recipesArray, showDeleteForOwner = true) {
  if(!recipesArray.length) return `<div class="not-found">Tidak ada resep.</div>`;
  return recipesArray.map(recipe => {
    const avgRating = getRecipeRating(recipe.id);
    const favActive = isFavorite(recipe.id) ? 'active-star' : '';
    const starIcon = isFavorite(recipe.id) ? 'fas fa-star' : 'far fa-star';
    let deleteBtn = '';
    if(showDeleteForOwner && currentUser && (currentUser.role === 'admin' || recipe.userId === currentUser.email) && recipe.userId !== "system") {
      deleteBtn = `<button class="btn-delete delete-recipe-btn" data-id="${recipe.id}"><i class="fas fa-trash"></i> Hapus Resep</button>`;
    }
    return `
      <div class="recipe-card" data-id="${recipe.id}">
        <div class="favorite-star ${favActive}" data-id="${recipe.id}"><i class="${starIcon}"></i></div>
        <img class="card-img" src="${recipe.image}" alt="${recipe.name}" onerror="this.src='${placeholderImage}'">
        <div class="card-content">
          <div class="recipe-title">${recipe.name}<span class="rating-stars">${renderStars(avgRating, true)}</span></div>
          <div class="meta-info"><span>📍 ${recipe.region}</span> • 🕒 ${recipe.time} • 🏷️ ${recipe.category}</div>
          <div class="recipe-desc">${recipe.description.substring(0, 80)}...</div>
          <button class="btn-detail view-detail" data-id="${recipe.id}">Lihat & Komentar</button>
          ${deleteBtn}
        </div>
      </div>
    `;
  }).join('');
}

// VIEWS
let activeCategory = "Daging";
function renderHome() {
  const popularIds = [1,3,2,5,6,8];
  const popular = getAllRecipes().filter(r => popularIds.includes(r.id)).slice(0,6);
  return `<div class="page-header"><h2>Resep Populer</h2></div><div class="recipes-grid">${renderRecipes(popular, true)}</div>`;
}
function renderKategori() {
  const filtered = getAllRecipes().filter(r => r.category === activeCategory);
  let chips = `<div class="category-filters">`;
  categoriesList.forEach(cat => { chips += `<button class="cat-chip ${activeCategory===cat?'active-cat':''}" data-cat="${cat}">${cat}</button>`; });
  chips += `</div><div class="recipes-grid">${renderRecipes(filtered, true)}</div>`;
  return chips;
}
function renderFavorite() {
  if(!currentUser) return `<div class="not-found">Login untuk melihat favorit.</div>`;
  const all = getAllRecipes();
  return `<div class="page-header"><h2>Resep Favorit</h2></div><div class="recipes-grid">${renderRecipes(all.filter(r => isFavorite(r.id)), true)}</div>`;
}
function renderTambahResep() {
  if(!currentUser) return `<div class="not-found">Silakan login.</div>`;
  
  const categoryOptions = backendCategories.length 
    ? backendCategories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')
    : `<option value="">Tidak ada kategori</option>`;
  
  const ingredientCheckboxes = backendIngredients.length
    ? backendIngredients.map(ing => `
        <div style="margin: 8px 0; display: flex; align-items: center;">
          <input type="checkbox" id="ingredient_${ing.id}" value="${ing.id}" class="recipe-ingredient-checkbox">
          <label for="ingredient_${ing.id}" style="margin-left: 8px; cursor: pointer;">${ing.name}</label>
          <input type="text" class="ingredient-qty-input" data-ingredient-id="${ing.id}" placeholder="Jumlah" style="margin-left: auto; width: 100px; padding: 4px;">
        </div>
      `).join('')
    : `<p>Tidak ada bahan tersedia</p>`;

  return `<div class="page-header"><h2>Tambah Resep</h2></div>
    <div class="add-recipe-form">
      <form id="formTambahResep">
        <div class="form-grid">
          <div class="form-row"><label>Nama Resep *</label><input type="text" id="recipeName" required></div>
          <div class="form-row"><label>Kategori *</label><select id="recipeCategory" required>${categoryOptions}</select></div>
          <div class="form-row"><label>Bahan-bahan *</label><div style="border: 1px solid #ccc; padding: 10px; border-radius: 4px; max-height: 150px; overflow-y: auto;">${ingredientCheckboxes}</div></div>
          <div class="form-row"><label>Langkah Memasak (baris baru) *</label><textarea id="recipeSteps" rows="6" required></textarea></div>
          <button type="submit" class="btn-submit">Simpan Resep</button>
        </div>
      </form>
    </div>`;
}
function renderProfil() {
  if(!currentUser) return `<div class="not-found">Login untuk melihat profil.</div>`;
  return `<div class="page-header"><h2>Profil ${currentUser.username}</h2></div>
    <div class="profile-stats"><span>Total resep Anda: ${getUserUploadedRecipes().length}</span> <span>Role: ${currentUser.role === 'admin' ? 'Admin' : 'User'}</span></div>
    <h3>Resep yang Anda unggah:</h3>
    <div class="recipes-grid">${renderRecipes(getUserUploadedRecipes(), true)}</div>`;
}
function renderAdminDashboard() {
  if(!currentUser || currentUser.role !== 'admin') return `<div class="not-found">Akses ditolak.</div>`;
  const allRecipes = getAllRecipes();
  let allComments = [];
  for(let rid in ratingsData) {
    const recipe = allRecipes.find(r => r.id == rid);
    ratingsData[rid].comments.forEach((c, idx) => allComments.push({ recipeId: rid, recipeName: recipe?.name || "?", comment: c, idx }));
  }
  return `<div class="page-header"><h2>Dashboard Admin</h2></div>
    <div class="admin-dashboard">
      <div class="admin-section"><h3>Semua Resep</h3><div class="recipes-grid">${renderRecipes(allRecipes, true)}</div></div>
      <div class="admin-section"><h3>Semua Komentar</h3>${allComments.map(c => `
        <div class="comment-item"><strong>${c.comment.name}</strong> ${renderStars(c.comment.rating, false)}<br><small>${c.comment.date}</small><br><strong>Resep:</strong> ${c.recipeName}<br><p>${c.comment.text}</p>
        <button class="btn-delete delete-comment-admin" data-recipe="${c.recipeId}" data-idx="${c.idx}" style="width:auto; padding:4px 12px;">Hapus Komentar</button></div>`).join('')}</div>
    </div>`;
}

// MODAL DETAIL dengan rating opsional komentar
let currentModalRecipe = null;
let selectedRating = 0;

function openModal(recipe) {
  currentModalRecipe = recipe;
  const modal = document.getElementById('recipeModal');
  const avgRating = getRecipeRating(recipe.id);
  const userRating = getUserRating(recipe.id);
  const userCommentText = getUserCommentText(recipe.id);
  
  // Siapkan HTML untuk modal
  let modalHTML = `
    <button class="close-modal" id="closeModalBtn">&times;</button>
    <img class="modal-img" src="${recipe.image}" alt="${recipe.name}" onerror="this.src='${placeholderImage}'">
    <h2 style="color: var(--brown-dark); margin-bottom: 0.5rem;">${recipe.name}</h2>
    <div style="margin-bottom: 0.8rem;">
      <span style="background: var(--green-pale); padding: 0.2rem 0.8rem; border-radius: 20px; font-size: 0.8rem;">🏷️ ${recipe.category}</span>
      <span style="background: var(--green-pale); padding: 0.2rem 0.8rem; border-radius: 20px; font-size: 0.8rem; margin-left: 0.5rem;">📍 ${recipe.region}</span>
    </div>
    <div style="margin-bottom: 0.8rem;">
      <div><strong>Rata-rata:</strong> ${renderStars(avgRating, true)}</div>
      ${userRating ? `<div><strong>Rating Anda:</strong> ${renderStars(userRating, false)} (${userRating}.0/5)</div>` : '<div><em>Anda belum memberi rating</em></div>'}
    </div>
    <h3>Deskripsi:</h3>
    <p style="margin-bottom: 1rem;">${recipe.description}</p>
    <h3>Bahan - bahan:</h3>
    <ul style="margin-bottom: 1rem; margin-left: 1.5rem;">
      ${recipe.ingredients.map(i => `<li>${i}</li>`).join('')}
    </ul>
    <h3>Langkah - langkah:</h3>
    <ol style="margin-bottom: 1rem; margin-left: 1.5rem;">
      ${recipe.steps.map((s, i) => `<li>${s}</li>`).join('')}
    </ol>
  `;
  
  // Bagian komentar dan rating (dengan komentar opsional)
  const comments = getComments(recipe.id);
  let commentsHTML = `<h3>Komentar & Rating Pengguna Lain</h3>`;
  commentsHTML += comments.length ? comments.map((c, idx) => {
    const canDelete = (currentUser && (currentUser.role === 'admin' || c.userId === currentUser.email));
    return `<div class="comment-item" data-comment-idx="${idx}">
              <strong>${c.name}</strong> ${renderStars(c.rating, false)}<br>
              <small>${c.date}</small>
              <p>${c.text}</p>
              ${canDelete ? `<button class="delete-comment-btn" data-recipe="${recipe.id}" data-idx="${idx}">Hapus</button>` : ''}
            </div>`;
  }).join('') : '<p>Belum ada komentar.</p>';
  
  let ratingFormHTML = '';
  if(!currentUser) {
    ratingFormHTML = `<div class="login-prompt">Login untuk memberi rating & komentar.</div>`;
  } else {
    ratingFormHTML = `
      <div style="margin-top: 1.5rem; border-top: 1px solid var(--brown-light); padding-top: 1rem;">
        <h3>Berikan Rating & Komentar (komentar opsional)</h3>
        <input type="text" id="commenterName" placeholder="Nama" style="width:100%; margin-bottom:8px;" value="${currentUser.username}">
        <textarea id="commentText" rows="2" placeholder="Komentar (boleh dikosongkan jika hanya ingin memberi rating)" style="width:100%; margin-bottom:8px;">${userCommentText !== "(Tanpa komentar)" ? userCommentText : ""}</textarea>
        <div class="star-rating-input" id="starRatingInputModal">
          <i class="far fa-star" data-rating="1"></i><i class="far fa-star" data-rating="2"></i>
          <i class="far fa-star" data-rating="3"></i><i class="far fa-star" data-rating="4"></i><i class="far fa-star" data-rating="5"></i>
        </div>
        <button id="submitRatingBtn" class="btn-submit" style="margin-top:12px;">Kirim Rating & Komentar</button>
      </div>
    `;
  }
  
  // Gabungkan semua ke dalam modal-content
  const modalContent = document.querySelector('#recipeModal .modal-content');
  modalContent.innerHTML = modalHTML + commentsHTML + `<div id="ratingFormContainer">${ratingFormHTML}</div>`;
  
  // Pasang event listener untuk tombol close
  const closeBtn = document.getElementById('closeModalBtn');
  closeBtn.onclick = () => { modal.style.display = 'none'; document.body.style.overflow = ''; };
  
  // Jika user login, siapkan form rating
  if(currentUser) {
    // Set rating bintang sesuai rating user yang sudah ada (jika ada)
    const stars = document.querySelectorAll('#starRatingInputModal i');
    const existingRating = getUserRating(recipe.id);
    if(existingRating) {
      selectedRating = existingRating;
      stars.forEach(star => {
        const ratingVal = parseInt(star.getAttribute('data-rating'));
        if(ratingVal <= existingRating) {
          star.classList.remove('far'); star.classList.add('fas','selected');
        } else {
          star.classList.remove('fas','selected'); star.classList.add('far');
        }
      });
    } else {
      selectedRating = 0;
      stars.forEach(star => { star.classList.remove('fas','selected'); star.classList.add('far'); });
    }
    
    stars.forEach(star => star.onclick = () => {
      selectedRating = parseInt(star.getAttribute('data-rating'));
      stars.forEach(s => {
        if(parseInt(s.getAttribute('data-rating')) <= selectedRating) {
          s.classList.remove('far'); s.classList.add('fas','selected');
        } else {
          s.classList.remove('fas','selected'); s.classList.add('far');
        }
      });
    });
    
    document.getElementById('submitRatingBtn').onclick = () => {
      if(!currentUser) return showToast('Login dulu', 'error');
      if(selectedRating === 0) return showToast('Pilih rating bintang 1-5', 'error');
      const name = document.getElementById('commenterName').value.trim() || currentUser.username;
      const comment = document.getElementById('commentText').value.trim();
      addOrUpdateComment(recipe.id, name, comment, selectedRating, currentUser.email);
      openModal(recipe); // refresh modal
    };
  }
  
  // Pasang event hapus komentar
  document.querySelectorAll('.delete-comment-btn').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const recipeId = parseInt(btn.getAttribute('data-recipe'));
      const idx = parseInt(btn.getAttribute('data-idx'));
      const commentDivElement = btn.closest('.comment-item');
      deleteCommentWithConfirm(recipeId, idx, currentUser?.email, commentDivElement);
    };
  });
  
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

// EVENT HANDLER
function attachCardEvents() {
  document.querySelectorAll('.favorite-star').forEach(el => { el.removeEventListener('click', favHandler); el.addEventListener('click', favHandler); });
  document.querySelectorAll('.view-detail').forEach(btn => { btn.removeEventListener('click', detailHandler); btn.addEventListener('click', detailHandler); });
  document.querySelectorAll('.delete-recipe-btn').forEach(btn => btn.onclick = (e) => { e.stopPropagation(); deleteRecipeWithConfirm(parseInt(btn.getAttribute('data-id'))); });
  document.querySelectorAll('.delete-comment-admin').forEach(btn => btn.onclick = () => { const rid = parseInt(btn.getAttribute('data-recipe')), idx = parseInt(btn.getAttribute('data-idx')); deleteCommentWithConfirm(rid, idx, currentUser?.email, null); });
}
function favHandler(e) { e.stopPropagation(); toggleFavorite(parseInt(e.currentTarget.getAttribute('data-id'))); }
function detailHandler(e) { const id = parseInt(e.currentTarget.getAttribute('data-id')); const recipe = getAllRecipes().find(r => r.id === id); if(recipe) openModal(recipe); }
function attachCategoryChips() { document.querySelectorAll('.cat-chip').forEach(chip => chip.onclick = () => { activeCategory = chip.getAttribute('data-cat'); renderCurrentView(); }); }
function attachFormSubmit() { 
  const form = document.getElementById('formTambahResep');
  if(form) {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('recipeName').value.trim();
      const categoryId = document.getElementById('recipeCategory').value;
      const stepsText = document.getElementById('recipeSteps').value.trim();
      
      if(!name) { showToast('Nama resep wajib', 'error'); return; }
      if(!categoryId) { showToast('Pilih kategori', 'error'); return; }
      if(!stepsText) { showToast('Langkah memasak wajib', 'error'); return; }
      
      const ingredientCheckboxes = document.querySelectorAll('.recipe-ingredient-checkbox:checked');
      if(ingredientCheckboxes.length === 0) {
        showToast('Pilih minimal satu bahan', 'error');
        return;
      }
      
      const ingredientIds = Array.from(ingredientCheckboxes).map(cb => parseInt(cb.value));
      const ingredientQuantities = {};
      ingredientCheckboxes.forEach(cb => {
        const ingredientId = cb.value;
        const qtyInput = document.querySelector(`.ingredient-qty-input[data-ingredient-id="${ingredientId}"]`);
        if(qtyInput) {
          const ingredient = backendIngredients.find(i => i.id == ingredientId);
          if(ingredient) {
            ingredientQuantities[ingredient.name] = qtyInput.value.trim() || '1';
          }
        }
      });
      
      const success = await addNewRecipe({
        name,
        categoryId,
        steps: stepsText,
        ingredientIds,
        ingredientQuantities
      });
      
      if(success) {
        form.reset();
        currentView = "profil";
        renderCurrentView();
        highlightNav();
      }
    };
  }
}


let currentView = "home";
function renderCurrentView() {
  const main = document.getElementById('mainContent');
  if(!main) return;
  if(currentView === 'home') main.innerHTML = renderHome();
  else if(currentView === 'kategori') main.innerHTML = renderKategori();
  else if(currentView === 'favorite') main.innerHTML = renderFavorite();
  else if(currentView === 'tambah') main.innerHTML = renderTambahResep();
  else if(currentView === 'profil') main.innerHTML = renderProfil();
  else if(currentView === 'admin') main.innerHTML = renderAdminDashboard();
  attachCardEvents();
  if(currentView === 'kategori') attachCategoryChips();
  if(currentView === 'tambah') attachFormSubmit();
}
function setupNav() {
  const navBtns = document.querySelectorAll('.nav-btn');
  navBtns.forEach(btn => {
    btn.removeEventListener('click', navClickHandler);
    btn.addEventListener('click', navClickHandler);
  });
}
function navClickHandler(e) {
  const view = e.currentTarget.getAttribute('data-view');
  if((view === 'tambah' || view === 'favorite' || view === 'profil') && !currentUser) {
    showToast('Login dulu untuk mengakses halaman ini', 'error');
    return;
  }
  if(view === 'admin' && (!currentUser || currentUser.role !== 'admin')) {
    showToast('Hanya admin', 'error');
    return;
  }
  currentView = view;
  if(view === 'kategori') activeCategory = "Daging";
  highlightNav();
  renderCurrentView();
}
function highlightNav() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    if(btn.getAttribute('data-view') === currentView) btn.classList.add('active');
    else btn.classList.remove('active');
  });
}

// AUTH
function showAuthModal(registerMode = false) {
  const modal = document.getElementById('authModal');
  document.getElementById('authTitle').innerText = registerMode ? "Daftar" : "Login";
  document.getElementById('authSubmitBtn').innerText = registerMode ? "Daftar" : "Masuk";
  document.getElementById('usernameField').style.display = registerMode ? 'block' : 'none';
  document.getElementById('authSwitchText').innerHTML = registerMode ? `Sudah punya akun? <a href="#" id="switchToLogin">Login</a>` : `Belum punya akun? <a href="#" id="switchToRegister">Daftar</a>`;
  const switchLink = registerMode ? document.getElementById('switchToLogin') : document.getElementById('switchToRegister');
  if(switchLink) switchLink.onclick = (e) => { e.preventDefault(); showAuthModal(!registerMode); };
  document.getElementById('authError').style.display = 'none';
  modal.style.display = 'flex';
  const newSubmit = document.getElementById('authSubmitBtn').cloneNode(true);
  document.getElementById('authSubmitBtn').parentNode.replaceChild(newSubmit, document.getElementById('authSubmitBtn'));
  newSubmit.onclick = async () => {
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPassword').value;
    const username = document.getElementById('authUsername').value.trim();

    if (!email || password.length < 6 || (registerMode && !username)) {
      document.getElementById('authError').innerText = "Semua field wajib diisi, password minimal 6 karakter";
      document.getElementById('authError').style.display = 'block';
      return;
    }

    try {
      if (registerMode) {
        const response = await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username, email, password })
        });
        if (!response.ok) {
          const errorText = await response.text();
          document.getElementById('authError').innerText = errorText || 'Registrasi gagal';
          document.getElementById('authError').style.display = 'block';
          return;
        }
        alert('Registrasi berhasil! Silakan login.');
        showAuthModal(false);
        return;
      }

      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      if (!response.ok) {
        const errorText = await response.text();
        document.getElementById('authError').innerText = errorText || 'Email atau password salah';
        document.getElementById('authError').style.display = 'block';
        return;
      }

      const data = await response.json();
      authToken = data.token;
      currentUser = { username: data.username, email, role: data.username === 'admin' ? 'admin' : 'user' };
      saveSession();
      updateUIAfterAuth();
      await fetchBackendCategories();
      await fetchBackendIngredients();
      await fetchBackendRecipes();
      closeAuthModal();
      renderCurrentView();
    } catch (error) {
      console.error(error);
      document.getElementById('authError').innerText = 'Terjadi kesalahan jaringan';
      document.getElementById('authError').style.display = 'block';
    }
  };
}
function closeAuthModal() { document.getElementById('authModal').style.display = 'none'; }
function updateUIAfterAuth() {
  const g = document.getElementById('userGreeting'), a = document.getElementById('authBtn'), ad = document.getElementById('adminDashboardBtn');
  if(currentUser) { g.innerText = `Halo, ${currentUser.username}`; a.innerText = "Logout"; a.onclick = () => logoutWithConfirm(); ad.style.display = currentUser.role === 'admin' ? 'inline-flex' : 'none'; }
  else { g.innerText = ""; a.innerText = "Login"; a.onclick = () => showAuthModal(false); ad.style.display = 'none'; }
}
function modalInit() {
  const modal = document.getElementById('recipeModal');
  window.onclick = (e) => { if(e.target === modal) { modal.style.display = 'none'; document.body.style.overflow = ''; } };
  document.getElementById('closeAuthModal').onclick = () => closeAuthModal();
  window.addEventListener('click', (e) => { if(e.target === document.getElementById('authModal')) closeAuthModal(); });
}

// INIT
async function initApp() {
  loadAllData();
  setupNav();
  modalInit();
  updateUIAfterAuth();
  if (currentUser) {
    await fetchBackendCategories();
    await fetchBackendIngredients();
    await fetchBackendRecipes();
  }
  renderCurrentView();
}

initApp();