// ===== VARIABLES GLOBALES =====
let adherents = [];
let documents = [];
let photos = [];
let videos = [];
let histoireText = "L'histoire de notre Respectable Loge sera bientôt disponible...";

// ===== FONCTIONS DE VALIDATION ET NETTOYAGE DES DATES =====
function isValidDate(dateString) {
    if (!dateString || dateString.trim() === '') return false;
    
    const dateRegex = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$|^(\d{4})-(\d{1,2})-(\d{1,2})$/;
    
    if (!dateRegex.test(dateString.trim())) return false;
    
    const date = parseDate(dateString);
    return date && !isNaN(date.getTime()) && date.getFullYear() > 1900 && date.getFullYear() < 2100;
}

function parseDate(dateString) {
    if (!dateString || dateString.trim() === '') return null;
    
    const cleaned = dateString.trim();
    
    // Format ISO (YYYY-MM-DD)
    if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(cleaned)) {
        const date = new Date(cleaned);
        return isNaN(date.getTime()) ? null : date;
    }
    
    // Formats DD/MM/YYYY ou DD-MM-YYYY
    const match = cleaned.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
    if (match) {
        let [, day, month, year] = match;
        
        if (year.length === 2) {
            const currentYear = new Date().getFullYear();
            const currentCentury = Math.floor(currentYear / 100) * 100;
            year = parseInt(year) <= 30 ? currentCentury + parseInt(year) : currentCentury - 100 + parseInt(year);
        }
        
        const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
        
        if (date.getDate() == day && date.getMonth() == month - 1 && date.getFullYear() == year) {
            return date;
        }
    }
    
    return null;
}

function formatDate(date) {
    if (!date || isNaN(date.getTime())) return '';
    
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    
    return `${day}/${month}/${year}`;
}

function cleanDateString(dateString) {
    if (!dateString || dateString.trim() === '') return '';
    
    const parsed = parseDate(dateString);
    return parsed ? formatDate(parsed) : '';
}

function formatDateForInput(dateString) {
    const date = parseDate(dateString);
    if (!date) return '';
    
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    
    return `${year}-${month}-${day}`;
}

// ===== FONCTIONS DE SAUVEGARDE ET CHARGEMENT =====
function saveData() {
    try {
        // Nettoyage des dates avant sauvegarde
        const cleanedDocuments = documents.map(doc => ({
            ...doc,
            date: cleanDateString(doc.date)
        }));
        
        const cleanedAdherents = adherents.map(adh => ({
            ...adh,
            dateNaissance: cleanDateString(adh.dateNaissance)
        }));
        
        localStorage.setItem('adherents', JSON.stringify(cleanedAdherents));
        localStorage.setItem('documents', JSON.stringify(cleanedDocuments));
        localStorage.setItem('photos', JSON.stringify(photos));
        localStorage.setItem('videos', JSON.stringify(videos));
        localStorage.setItem('histoireText', histoireText);
        
        console.log('✅ Données sauvegardées avec succès');
    } catch (error) {
        console.error('❌ Erreur lors de la sauvegarde:', error);
    }
}

function loadData() {
    try {
        const savedAdherents = localStorage.getItem('adherents');
        const savedDocuments = localStorage.getItem('documents');
        const savedPhotos = localStorage.getItem('photos');
        const savedVideos = localStorage.getItem('videos');
        const savedHistoire = localStorage.getItem('histoireText');
        
        if (savedAdherents) {
            adherents = JSON.parse(savedAdherents).map(adh => ({
                ...adh,
                dateNaissance: cleanDateString(adh.dateNaissance)
            }));
        }
        
        if (savedDocuments) {
            documents = JSON.parse(savedDocuments).map(doc => ({
                ...doc,
                date: cleanDateString(doc.date)
            }));
        }
        
        if (savedPhotos) {
            photos = JSON.parse(savedPhotos);
        }
        
        if (savedVideos) {
            videos = JSON.parse(savedVideos);
        }
        
        if (savedHistoire) {
            histoireText = savedHistoire;
        }
        
        console.log('✅ Données chargées avec succès');
        updateCounts();
    } catch (error) {
        console.error('❌ Erreur lors du chargement:', error);
    }
}

// ===== FONCTIONS D'INTERFACE =====
function updateCounts() {
    document.getElementById('adherentsCount').textContent = adherents.length;
    document.getElementById('documentsCount').textContent = documents.length;
    document.getElementById('photosCount').textContent = photos.length;
    document.getElementById('videosCount').textContent = videos.length;
}

function showMainTab(tabName) {
    // Masquer tous les contenus
    const contents = document.querySelectorAll('.tab-content');
    contents.forEach(content => content.classList.add('hidden'));
    
    // Réinitialiser tous les onglets
    const tabs = document.querySelectorAll('[id$="Tab"]');
    tabs.forEach(tab => {
        tab.classList.remove('border-indigo-500', 'text-indigo-600');
        tab.classList.add('border-transparent', 'text-gray-500');
    });
    
    // Afficher le contenu sélectionné
    const selectedContent = document.getElementById(tabName + 'Content');
    if (selectedContent) {
        selectedContent.classList.remove('hidden');
    }
    
    // Activer l'onglet sélectionné
    const selectedTab = document.getElementById(tabName + 'Tab');
    if (selectedTab) {
        selectedTab.classList.remove('border-transparent', 'text-gray-500');
        selectedTab.classList.add('border-indigo-500', 'text-indigo-600');
    }
    
    // Charger le contenu spécifique
    switch(tabName) {
        case 'adherents':
            loadAdherentsTable();
            break;
        case 'documents':
            loadDocumentsTable();
            break;
        case 'photosVideos':
            loadPhotosVideosAdmin();
            break;
        case 'histoire':
            loadHistoireAdmin();
            break;
    }
}

// ===== GESTION DES ADHÉRENTS =====
function loadAdherentsTable() {
    const tbody = document.getElementById('adherentsTableBody');
    tbody.innerHTML = '';
    
    adherents.forEach((adherent, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${adherent.nom}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${adherent.prenom}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${adherent.matricule}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${adherent.grade}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                ${adherent.email ? `<a href="mailto:${adherent.email}" class="text-blue-600 hover:underline">${adherent.email}</a>` : '-'}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                <button onclick="editAdherent(${index})" class="btn-secondary">
                    <i data-lucide="edit-2" class="h-3 w-3 inline mr-1"></i>
                    Modifier
                </button>
                <button onclick="deleteAdherent(${index})" class="btn-danger">
                    <i data-lucide="trash-2" class="h-3 w-3 inline mr-1"></i>
                    Supprimer
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
    
    // Réinitialiser les icônes
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function openAdherentModal(index = null) {
    const isEdit = index !== null;
    const adherent = isEdit ? adherents[index] : null;
    
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 class="text-lg font-semibold mb-4">${isEdit ? 'Modifier' : 'Nouvel'} Adhérent</h3>
            <form id="adherentForm">
                <div class="grid grid-cols-2 gap-4 mb-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Nom</label>
                        <input type="text" id="adherentNom" value="${adherent ? adherent.nom : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">Prénom</label>
                        <input type="text" id="adherentPrenom" value="${adherent ? adherent.prenom : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                    </div>
                </div>
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Matricule</label>
                    <input type="text" id="adherentMatricule" value="${adherent ? adherent.matricule : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                </div>
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Grade</label>
                    <select id="adherentGrade" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                        <option value="1er Degré" ${adherent && adherent.grade === '1er Degré' ? 'selected' : ''}>1er Degré</option>
                        <option value="2ème Degré" ${adherent && adherent.grade === '2ème Degré' ? 'selected' : ''}>2ème Degré</option>
                        <option value="3ème Degré" ${adherent && adherent.grade === '3ème Degré' ? 'selected' : ''}>3ème Degré</option>
                    </select>
                </div>
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Date de naissance</label>
                    <input type="date" id="adherentDate" value="${adherent && adherent.dateNaissance ? formatDateForInput(adherent.dateNaissance) : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                </div>
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Portable</label>
                    <input type="tel" id="adherentPortable" value="${adherent ? adherent.portable : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                </div>
                <div class="mb-6">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input type="email" id="adherentEmail" value="${adherent ? adherent.email : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                </div>
                <div class="flex justify-end space-x-3">
                    <button type="button" onclick="closeModal()" class="px-4 py-2 text-gray-600 hover:text-gray-800">Annuler</button>
                    <button type="submit" class="btn-primary">${isEdit ? 'Modifier' : 'Ajouter'}</button>
                </div>
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    document.getElementById('adherentForm').addEventListener('submit', function(e) {
        e.preventDefault();
        saveAdherent(index);
    });
}

function saveAdherent(index) {
    const nom = document.getElementById('adherentNom').value.trim();
    const prenom = document.getElementById('adherentPrenom').value.trim();
    const matricule = document.getElementById('adherentMatricule').value.trim();
    const grade = document.getElementById('adherentGrade').value;
    const dateInput = document.getElementById('adherentDate').value;
    const portable = document.getElementById('adherentPortable').value.trim();
    const email = document.getElementById('adherentEmail').value.trim();
    
    if (!nom || !prenom || !matricule) {
        alert('Le nom, prénom et matricule sont obligatoires.');
        return;
    }
    
    const adherentData = {
        nom,
        prenom,
        matricule,
        grade,
        dateNaissance: dateInput ? formatDate(new Date(dateInput)) : '',
        portable,
        email
    };
    
    if (index !== null) {
        adherents[index] = adherentData;
    } else {
        adherents.push(adherentData);
    }
    
    saveData();
    closeModal();
    loadAdherentsTable();
    updateCounts();
}

function editAdherent(index) {
    openAdherentModal(index);
}

function deleteAdherent(index) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet adhérent ?')) {
        adherents.splice(index, 1);
        saveData();
        loadAdherentsTable();
        updateCounts();
    }
}

// ===== GESTION DES DOCUMENTS =====
function loadDocumentsTable() {
    const tbody = document.getElementById('documentsTableBody');
    tbody.innerHTML = '';
    
    documents.forEach((doc, index) => {
        const displayDate = cleanDateString(doc.date) || 'Non spécifiée';
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${doc.nom}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${doc.type}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${doc.conferencier || '-'}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${displayDate}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${doc.niveauAcces}${getDegreeSuffix(doc.niveauAcces)}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                ${doc.url ? `<a href="${doc.url}" target="_blank" class="text-blue-600 hover:underline text-xs">Consulter</a>` : ''}
                <button onclick="editDocument(${index})" class="btn-secondary">
                    <i data-lucide="edit-2" class="h-3 w-3 inline mr-1"></i>
                    Modifier
                </button>
                <button onclick="deleteDocument(${index})" class="btn-danger">
                    <i data-lucide="trash-2" class="h-3 w-3 inline mr-1"></i>
                    Supprimer
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
    
    // Réinitialiser les icônes
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
}

function getDegreeSuffix(niveau) {
    switch(parseInt(niveau)) {
        case 1: return 'er Degré';
        case 2: return 'ème Degré';
        case 3: return 'ème Degré';
        default: return '';
    }
}

function openDocumentModal(index = null) {
    const isEdit = index !== null;
    const document = isEdit ? documents[index] : null;
    
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 class="text-lg font-semibold mb-4">${isEdit ? 'Modifier' : 'Nouveau'} Document</h3>
            <form id="documentForm">
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Nom du document</label>
                    <input type="text" id="documentNom" value="${document ? document.nom : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                </div>
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Type de document</label>
                    <select id="documentType" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                        <option value="Planche d'apprenti" ${document && document.type === 'Planche d\'apprenti' ? 'selected' : ''}>Planche d'apprenti</option>
                        <option value="Planche de maître" ${document && document.type === 'Planche de maître' ? 'selected' : ''}>Planche de maître</option>
                        <option value="Planche de compagnon" ${document && document.type === 'Planche de compagnon' ? 'selected' : ''}>Planche de compagnon</option>
                        <option value="Planche tracée" ${document && document.type === 'Planche tracée' ? 'selected' : ''}>Planche tracée</option>
                        <option value="Mot de l'orateur" ${document && document.type === 'Mot de l\'orateur' ? 'selected' : ''}>Mot de l'orateur</option>
                        <option value="Rituel" ${document && document.type === 'Rituel' ? 'selected' : ''}>Rituel</option>
                    </select>
                </div>
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Conférencier</label>
                    <input type="text" id="documentConferencier" value="${document ? document.conferencier : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                </div>
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Date</label>
                    <input type="date" id="documentDate" value="${document && document.date ? formatDateForInput(document.date) : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                </div>
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Niveau d'accès</label>
                    <select id="documentNiveau" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                        <option value="1" ${document && document.niveauAcces == 1 ? 'selected' : ''}>1er Degré</option>
                        <option value="2" ${document && document.niveauAcces == 2 ? 'selected' : ''}>2ème Degré</option>
                        <option value="3" ${document && document.niveauAcces == 3 ? 'selected' : ''}>3ème Degré</option>
                    </select>
                </div>
                <div class="mb-6">
                    <label class="block text-sm font-medium text-gray-700 mb-2">URL Google Drive</label>
                    <input type="url" id="documentUrl" value="${document ? document.url : ''}" placeholder="https://drive.google.com/file/d/..." class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                </div>
                <div class="flex justify-end space-x-3">
                    <button type="button" onclick="closeModal()" class="px-4 py-2 text-gray-600 hover:text-gray-800">Annuler</button>
                    <button type="submit" class="btn-primary">${isEdit ? 'Modifier' : 'Ajouter'}</button>
                </div>
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    document.getElementById('documentForm').addEventListener('submit', function(e) {
        e.preventDefault();
        saveDocument(index);
    });
}

function saveDocument(index) {
    const nom = document.getElementById('documentNom').value.trim();
    const type = document.getElementById('documentType').value;
    const conferencier = document.getElementById('documentConferencier').value.trim();
    const dateInput = document.getElementById('documentDate').value;
    const niveauAcces = document.getElementById('documentNiveau').value;
    const url = document.getElementById('documentUrl').value.trim();
    
    if (!nom) {
        alert('Le nom du document est obligatoire.');
        return;
    }
    
    const documentData = {
        nom,
        type,
        conferencier,
        date: dateInput ? formatDate(new Date(dateInput)) : '',
        niveauAcces: parseInt(niveauAcces),
        url
    };
    
    if (index !== null) {
        documents[index] = documentData;
    } else {
        documents.push(documentData);
    }
    
    saveData();
    closeModal();
    loadDocumentsTable();
    updateCounts();
}

function editDocument(index) {
    openDocumentModal(index);
}

function deleteDocument(index) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) {
        documents.splice(index, 1);
        saveData();
        loadDocumentsTable();
        updateCounts();
    }
}

// ===== GESTION PHOTOS ET VIDÉOS =====
function loadPhotosVideosAdmin() {
    loadPhotosAdmin();
    loadVideosAdmin();
}

function loadPhotosAdmin() {
    const container = document.getElementById('photosAdminList');
    container.innerHTML = '';
    
    if (photos.length === 0) {
        container.innerHTML = '<p class="text-gray-500 col-span-full text-center">Aucune photo disponible.</p>';
        return;
    }
    
    photos.forEach((photo, index) => {
        const card = createMediaAdminCard(photo, 'photo', index);
        container.appendChild(card);
    });
}

function loadVideosAdmin() {
    const container = document.getElementById('videosAdminList');
    container.innerHTML = '';
    
    if (videos.length === 0) {
        container.innerHTML = '<p class="text-gray-500 col-span-full text-center">Aucune vidéo disponible.</p>';
        return;
    }
    
    videos.forEach((video, index) => {
        const card = createMediaAdminCard(video, 'video', index);
        container.appendChild(card);
    });
}

function createMediaAdminCard(media, type, index) {
    const card = document.createElement('div');
    card.className = 'bg-white border rounded-lg p-4 hover:shadow-md transition-shadow';
    
    const displayDate = cleanDateString(media.date) || 'Date non spécifiée';
    const icon = type === 'photo' ? '📸' : '🎥';
    
    card.innerHTML = `
        <div class="flex items-start justify-between mb-3">
            <h3 class="font-medium text-gray-900 flex items-center">
                <span class="mr-2">${icon}</span>
                <a href="${media.url}" target="_blank" class="text-blue-600 hover:text-blue-800 hover:underline">
                    ${media.titre}
                </a>
            </h3>
            <div class="flex space-x-2">
                <button onclick="editMedia('${type}', ${index})" class="btn-secondary">
                    <i data-lucide="edit-2" class="h-3 w-3 inline mr-1"></i>
                    Modifier
                </button>
                <button onclick="deleteMedia('${type}', ${index})" class="btn-danger">
                    <i data-lucide="trash-2" class="h-3 w-3 inline mr-1"></i>
                    Supprimer
                </button>
            </div>
        </div>
        <p class="text-sm text-gray-600 mb-2">${media.description}</p>
        <p class="text-xs text-gray-500">Date: ${displayDate}</p>
    `;
    
    return card;
}

function openPhotoModal(index = null) {
    openMediaModal('photo', index);
}

function openVideoModal(index = null) {
    openMediaModal('video', index);
}

function openMediaModal(type, index = null) {
    const isEdit = index !== null;
    const media = isEdit ? (type === 'photo' ? photos[index] : videos[index]) : null;
    
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 class="text-lg font-semibold mb-4">${isEdit ? 'Modifier' : 'Ajouter'} ${type === 'photo' ? 'une photo' : 'une vidéo'}</h3>
            <form id="mediaForm">
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Titre</label>
                    <input type="text" id="mediaTitre" value="${media ? media.titre : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                </div>
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <textarea id="mediaDescription" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" rows="3">${media ? media.description : ''}</textarea>
                </div>
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">URL Google Drive</label>
                    <input type="url" id="mediaUrl" value="${media ? media.url : ''}" placeholder="https://drive.google.com/file/d/..." class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" required>
                </div>
                <div class="mb-6">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Date</label>
                    <input type="date" id="mediaDate" value="${media && media.date ? formatDateForInput(media.date) : ''}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500">
                </div>
                <div class="flex justify-end space-x-3">
                    <button type="button" onclick="closeModal()" class="px-4 py-2 text-gray-600 hover:text-gray-800">Annuler</button>
                    <button type="submit" class="btn-primary">${isEdit ? 'Modifier' : 'Ajouter'}</button>
                </div>
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    document.getElementById('mediaForm').addEventListener('submit', function(e) {
        e.preventDefault();
        saveMedia(type, index);
    });
}

function saveMedia(type, index) {
    const titre = document.getElementById('mediaTitre').value.trim();
    const description = document.getElementById('mediaDescription').value.trim();
    const url = document.getElementById('mediaUrl').value.trim();
    const dateInput = document.getElementById('mediaDate').value;
    
    if (!titre || !url) {
        alert('Le titre et l\'URL sont obligatoires.');
        return;
    }
    
    const mediaData = {
        titre,
        description,
        url,
        date: dateInput ? formatDate(new Date(dateInput)) : ''
    };
    
    if (index !== null) {
        // Modification
        if (type === 'photo') {
            photos[index] = mediaData;
        } else {
            videos[index] = mediaData;
        }
    } else {
        // Ajout
        if (type === 'photo') {
            photos.push(mediaData);
        } else {
            videos.push(mediaData);
        }
    }
    
    saveData();
    closeModal();
    loadPhotosVideosAdmin();
    updateCounts();
}

function editMedia(type, index) {
    openMediaModal(type, index);
}

function deleteMedia(type, index) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet élément ?')) {
        return;
    }
    
    if (type === 'photo') {
        photos.splice(index, 1);
    } else {
        videos.splice(index, 1);
    }
    
    saveData();
    loadPhotosVideosAdmin();
    updateCounts();
}

// ===== GESTION HISTOIRE =====
function loadHistoireAdmin() {
    const preview = document.getElementById('histoirePreview');
    preview.innerHTML = histoireText.replace(/\n/g, '<br>');
}

function editHistoire() {
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <h3 class="text-lg font-semibold mb-4">Modifier l'histoire de l'Etoile du Temple</h3>
            <form id="histoireForm">
                <div class="mb-6">
                    <textarea id="histoireTextarea" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500" rows="20" placeholder="Rédigez l'histoire de votre loge...">${histoireText}</textarea>
                </div>
                <div class="flex justify-end space-x-3">
                    <button type="button" onclick="closeModal()" class="px-4 py-2 text-gray-600 hover:text-gray-800">Annuler</button>
                    <button type="submit" class="btn-primary">Sauvegarder</button>
                </div>
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    document.getElementById('histoireForm').addEventListener('submit', function(e) {
        e.preventDefault();
        saveHistoire();
    });
}

function saveHistoire() {
    const newText = document.getElementById('histoireTextarea').value;
    histoireText = newText;
    saveData();
    closeModal();
    loadHistoireAdmin();
}

// ===== FONCTIONS D'IMPORT/EXPORT =====
function importAdherents() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                parseAdherentsCSV(e.target.result);
            };
            reader.readAsText(file);
        }
    };
    input.click();
}

function parseAdherentsCSV(csvText) {
    const lines = csvText.split('\n');
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    
    let imported = 0;
    let errors = [];
    
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
        
        if (values.length < headers.length) continue;
        
        const adherent = {};
        headers.forEach((header, index) => {
            adherent[header.toLowerCase()] = values[index] || '';
        });
        
        // Validation
        if (!adherent.nom || !adherent.prenom || !adherent.matricule) {
            errors.push(`Ligne ${i + 1}: Champs obligatoires manquants`);
            continue;
        }
        
        // Nettoyage de la date
        if (adherent.datenaissance) {
            adherent.dateNaissance = cleanDateString(adherent.datenaissance);
        }
        
        // Vérification des doublons
        const existingIndex = adherents.findIndex(a => a.matricule === adherent.matricule);
        if (existingIndex >= 0) {
            adherents[existingIndex] = {
                nom: adherent.nom,
                prenom: adherent.prenom,
                matricule: adherent.matricule,
                grade: adherent.grade || '1er Degré',
                dateNaissance: adherent.dateNaissance || '',
                portable: adherent.portable || '',
                email: adherent.email || ''
            };
        } else {
            adherents.push({
                nom: adherent.nom,
                prenom: adherent.prenom,
                matricule: adherent.matricule,
                grade: adherent.grade || '1er Degré',
                dateNaissance: adherent.dateNaissance || '',
                portable: adherent.portable || '',
                email: adherent.email || ''
            });
        }
        
        imported++;
    }
    
    saveData();
    loadAdherentsTable();
    updateCounts();
    
    if (errors.length > 0) {
        alert(`Import terminé avec ${imported} adhérents importés et ${errors.length} erreurs.`);
    } else {
        alert(`${imported} adhérents importés avec succès.`);
    }
}

function importDocuments() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    input.onchange = function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                parseDocumentsCSV(e.target.result);
            };
            reader.readAsText(file);
        }
    };
    input.click();
}

function parseDocumentsCSV(csvText) {
    const lines = csvText.split('\n');
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    
    let imported = 0;
    let errors = [];
    
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
        
        if (values.length < headers.length) continue;
        
        const doc = {};
        headers.forEach((header, index) => {
            doc[header.toLowerCase()] = values[index] || '';
        });
        
        // Validation
        if (!doc.nom) {
            errors.push(`Ligne ${i + 1}: Nom du document manquant`);
            continue;
        }
        
        // Nettoyage de la date
        if (doc.date) {
            doc.date = cleanDateString(doc.date);
        }
        
        // Mapping des niveaux
        let niveauAcces = 1;
        if (doc['niveau d\'acces'] || doc.niveauacces) {
            const niveau = doc['niveau d\'acces'] || doc.niveauacces;
            if (niveau.includes('2')) niveauAcces = 2;
            else if (niveau.includes('3')) niveauAcces = 3;
        }
        
        documents.push({
            nom: doc.nom,
            type: doc.type || 'Non défini',
            conferencier: doc.conferencier || '',
            date: doc.date || '',
            url: doc.lien || doc.url || '',
            niveauAcces: niveauAcces
        });
        
        imported++;
    }
    
    saveData();
    loadDocumentsTable();
    updateCounts();
    
    if (errors.length > 0) {
        alert(`Import terminé avec ${imported} documents importés et ${errors.length} erreurs.`);
    } else {
        alert(`${imported} documents importés avec succès.`);
    }
}

function exportAdherents() {
    const csvContent = "data:text/csv;charset=utf-8," 
        + "Nom,Prenom,Matricule,Grade,DateNaissance,Portable,Email\n"
        + adherents.map(a => 
            `"${a.nom}","${a.prenom}","${a.matricule}","${a.grade}","${a.dateNaissance}","${a.portable}","${a.email}"`
        ).join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'adherents.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function exportDocuments() {
    const csvContent = "data:text/csv;charset=utf-8," 
        + "Nom,Type,Conferencier,Date,Lien,Niveau d'acces\n"
        + documents.map(d => 
            `"${d.nom}","${d.type}","${d.conferencier}","${d.date}","${d.url}","${d.niveauAcces}"`
        ).join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'documents.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ===== FONCTIONS UTILITAIRES =====
function closeModal() {
    const modal = document.querySelector('.fixed.inset-0');
    if (modal) {
        modal.remove();
    }
}

// ===== INITIALISATION =====
document.addEventListener('DOMContentLoaded', function() {
    // Chargement des données
    loadData();
    
    // Initialisation des icônes Lucide
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
    
    // Affichage du tableau de bord par défaut
    showMainTab('dashboard');
    
    // Sauvegarde automatique toutes les 30 secondes
    setInterval(saveData, 30000);
});

// ===== FONCTIONS GLOBALES =====
window.showMainTab = showMainTab;
window.openAdherentModal = openAdherentModal;
window.editAdherent = editAdherent;
window.deleteAdherent = deleteAdherent;
window.openDocumentModal = openDocumentModal;
window.editDocument = editDocument;
window.deleteDocument = deleteDocument;
window.openPhotoModal = openPhotoModal;
window.openVideoModal = openVideoModal;
window.editMedia = editMedia;
window.deleteMedia = deleteMedia;
window.editHistoire = editHistoire;
window.importAdherents = importAdherents;
window.importDocuments = importDocuments;
window.exportAdherents = exportAdherents;
window.exportDocuments = exportDocuments;
window.closeModal = closeModal;