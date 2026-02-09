// ===== SYSTÈME DE GESTION DES ARCHIVES R.L731 "ETOILE DU TEMPLE" =====
// Version finale avec corrections complètes

// ===== VARIABLES GLOBALES =====
let currentUser = null;
let adherents = [];
let documents = [];
let photos = [];
let videos = [];
let history = '';

// ===== SYSTÈME DE NETTOYAGE ET VALIDATION DES DATES =====
class DateValidator {
    static cleanDate(dateStr) {
        if (!dateStr || dateStr === 'undefined' || dateStr === 'null' || dateStr === '') {
            return null;
        }
        
        // Nettoyer la chaîne
        let cleaned = String(dateStr).trim();
        
        // Si c'est déjà "Invalid Date" ou similaire, retourner null
        if (cleaned.toLowerCase().includes('invalid') || cleaned === 'NaN' || cleaned === 'Invalid Date') {
            return null;
        }
        
        // Essayer de parser différents formats
        const formats = [
            /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/, // DD/MM/YYYY
            /^(\d{1,2})-(\d{1,2})-(\d{4})$/, // DD-MM-YYYY
            /^(\d{4})-(\d{1,2})-(\d{1,2})$/, // YYYY-MM-DD
            /^(\d{1,2})\/(\d{1,2})\/(\d{2})$/, // DD/MM/YY
            /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/, // DD.MM.YYYY
            /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/, // YYYY/MM/DD
        ];
        
        for (let format of formats) {
            const match = cleaned.match(format);
            if (match) {
                let day, month, year;
                
                if (format.source.startsWith('^(\\d{4})')) {
                    // Format YYYY-MM-DD ou YYYY/MM/DD
                    year = parseInt(match[1]);
                    month = parseInt(match[2]);
                    day = parseInt(match[3]);
                } else {
                    // Formats DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
                    day = parseInt(match[1]);
                    month = parseInt(match[2]);
                    year = parseInt(match[3]);
                    
                    // Gérer les années à 2 chiffres
                    if (year < 100) {
                        year += year < 50 ? 2000 : 1900;
                    }
                }
                
                // Valider les valeurs
                if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 1900 && year <= 2100) {
                    // Créer la date et vérifier qu'elle est valide
                    const date = new Date(year, month - 1, day);
                    if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
                        return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
                    }
                }
            }
        }
        
        // Si aucun format ne correspond, essayer de parser directement
        try {
            const date = new Date(cleaned);
            if (!isNaN(date.getTime()) && date.getFullYear() >= 1900 && date.getFullYear() <= 2100) {
                const day = date.getDate().toString().padStart(2, '0');
                const month = (date.getMonth() + 1).toString().padStart(2, '0');
                const year = date.getFullYear();
                return `${day}/${month}/${year}`;
            }
        } catch (e) {
            // Ignorer les erreurs de parsing
        }
        
        return null;
    }
    
    static formatDate(dateStr) {
        // Nettoyer d'abord la date
        const cleaned = this.cleanDate(dateStr);
        if (cleaned) {
            return cleaned;
        }
        
        // Si la date ne peut pas être nettoyée, retourner un message approprié
        if (!dateStr || dateStr === 'undefined' || dateStr === 'null' || dateStr === '') {
            return 'Date non spécifiée';
        }
        
        // Si c'est une date invalide, essayer de la corriger
        const str = String(dateStr).trim();
        if (str.toLowerCase().includes('invalid') || str === 'NaN') {
            return 'Date non spécifiée';
        }
        
        return 'Date non spécifiée';
    }
    
    static isValidDate(dateStr) {
        return this.cleanDate(dateStr) !== null;
    }
    
    static sanitizeAllDates(data) {
        if (Array.isArray(data)) {
            return data.map(item => this.sanitizeAllDates(item));
        } else if (data && typeof data === 'object') {
            const sanitized = {};
            for (const [key, value] of Object.entries(data)) {
                if (key.toLowerCase().includes('date') || key === 'dateNaissance') {
                    sanitized[key] = this.cleanDate(value) || '';
                } else {
                    sanitized[key] = value;
                }
            }
            return sanitized;
        }
        return data;
    }
}

// ===== SYSTÈME DE PERSISTANCE DES DONNÉES =====
class DataPersistence {
    static save(key, data) {
        try {
            const jsonData = JSON.stringify(data);
            
            // Sauvegarder dans localStorage
            localStorage.setItem(key, jsonData);
            
            // Sauvegarder dans sessionStorage comme backup
            sessionStorage.setItem(key, jsonData);
            
            // Sauvegarder avec timestamp
            const timestamp = Date.now();
            localStorage.setItem(`${key}_timestamp`, timestamp.toString());
            
            console.log(`✅ Données sauvegardées: ${key} (${Array.isArray(data) ? data.length : 'object'} éléments)`);
            return true;
        } catch (error) {
            console.error(`❌ Erreur sauvegarde ${key}:`, error);
            return false;
        }
    }
    
    static load(key) {
        try {
            // Essayer localStorage d'abord
            let data = localStorage.getItem(key);
            
            // Si pas trouvé, essayer sessionStorage
            if (!data) {
                data = sessionStorage.getItem(key);
            }
            
            if (data) {
                const parsed = JSON.parse(data);
                console.log(`📂 Données chargées: ${key} (${Array.isArray(parsed) ? parsed.length : 'object'} éléments)`);
                return parsed;
            }
            
            return null;
        } catch (error) {
            console.error(`❌ Erreur chargement ${key}:`, error);
            return null;
        }
    }
    
    static clear(key) {
        try {
            localStorage.removeItem(key);
            sessionStorage.removeItem(key);
            localStorage.removeItem(`${key}_timestamp`);
            console.log(`🗑️ Données supprimées: ${key}`);
        } catch (error) {
            console.error(`❌ Erreur suppression ${key}:`, error);
        }
    }
}

// ===== SYSTÈME DE CLASSIFICATION DES DOCUMENTS =====
class DocumentClassifier {
    static mapTypeToCategory(type, accessLevel) {
        if (!type || type === 'undefined' || type === 'null') {
            console.warn('⚠️ Type de document vide ou invalide:', type);
            return 'autre';
        }
        
        const normalizedType = String(type).toLowerCase().trim();
        const level = parseInt(accessLevel) || 1;
        
        console.log(`🔍 Classification: type="${normalizedType}", niveau=${level}`);
        
        // Mapping des types vers les catégories avec gestion robuste
        const typeMapping = {
            "planche d'apprenti": "planche_apprenti",
            "planche de compagnon": "planche_compagnon", 
            "planche de maître": level === 1 ? "planche_maitre_1" : level === 2 ? "planche_maitre_2" : "planche_maitre",
            "planche de maitre": level === 1 ? "planche_maitre_1" : level === 2 ? "planche_maitre_2" : "planche_maitre", // Sans accent
            "planche tracée": level === 1 ? "planche_tracee_1" : level === 2 ? "planche_tracee_2" : "planche_tracee_3",
            "planche tracee": level === 1 ? "planche_tracee_1" : level === 2 ? "planche_tracee_2" : "planche_tracee_3", // Sans accent
            "mot de l'orateur": level === 1 ? "mot_orateur_1" : level === 2 ? "mot_orateur_2" : "mot_orateur_3",
            "mot de l orateur": level === 1 ? "mot_orateur_1" : level === 2 ? "mot_orateur_2" : "mot_orateur_3", // Sans apostrophe
            "rituel": level === 1 ? "rituel_1" : level === 2 ? "rituel_2" : "rituel_3"
        };
        
        const category = typeMapping[normalizedType] || 'autre';
        console.log(`✅ Catégorie assignée: ${category}`);
        
        return category;
    }
    
    static getCategoryTitle(category) {
        const titles = {
            'adherents': 'Adhérents',
            'planche_apprenti': 'Planches d\'Apprenti',
            'planche_compagnon': 'Planches de Compagnon',
            'planche_maitre': 'Planches de Maître 3ème Degré',
            'planche_maitre_1': 'Planches de Maître 1er Degré',
            'planche_maitre_2': 'Planches de Maître 2ème Degré',
            'planche_tracee_1': 'Planches Tracées 1er Degré',
            'planche_tracee_2': 'Planches Tracées 2ème Degré',
            'planche_tracee_3': 'Planches Tracées 3ème Degré',
            'mot_orateur_1': 'Mots de l\'Orateur 1er Degré',
            'mot_orateur_2': 'Mots de l\'Orateur 2ème Degré',
            'mot_orateur_3': 'Mots de l\'Orateur 3ème Degré',
            'rituel_1': 'Rituels 1er Degré',
            'rituel_2': 'Rituels 2ème Degré',
            'rituel_3': 'Rituels 3ème Degré',
            'autre': 'Autres Documents'
        };
        
        return titles[category] || 'Documents';
    }
    
    static filterDocumentsByCategory(documents, category, userLevel) {
        console.log(`🔍 Filtrage documents: catégorie="${category}", niveau utilisateur=${userLevel}`);
        console.log(`📊 Total documents à filtrer: ${documents.length}`);
        
        const filtered = documents.filter(doc => {
            // Vérifier le niveau d'accès
            if (doc.accessLevel > userLevel) {
                console.log(`❌ Document "${doc.nom}" exclu: niveau ${doc.accessLevel} > ${userLevel}`);
                return false;
            }
            
            // Vérifier la catégorie
            if (category === 'adherents') {
                return false; // Les adhérents ne sont pas des documents
            }
            
            const matches = doc.category === category;
            if (matches) {
                console.log(`✅ Document "${doc.nom}" inclus: catégorie ${doc.category}`);
            } else {
                console.log(`❌ Document "${doc.nom}" exclu: catégorie ${doc.category} ≠ ${category}`);
            }
            
            return matches;
        });
        
        console.log(`📊 Documents filtrés: ${filtered.length}/${documents.length}`);
        return filtered;
    }
    
    static validateAndFixDocument(doc) {
        // Nettoyer et valider le document
        const fixed = { ...doc };
        
        // Nettoyer la date
        if (fixed.date) {
            fixed.date = DateValidator.cleanDate(fixed.date) || '';
        }
        
        // Recalculer la catégorie si nécessaire
        if (!fixed.category || fixed.category === 'autre') {
            fixed.category = this.mapTypeToCategory(fixed.type, fixed.accessLevel);
        }
        
        // S'assurer que le type est défini
        if (!fixed.type || fixed.type === 'undefined' || fixed.type === 'null') {
            fixed.type = 'Non défini';
        }
        
        return fixed;
    }
    
    static validateAllDocuments(documents) {
        return documents.map(doc => this.validateAndFixDocument(doc));
    }
}

// ===== SYSTÈME DE CONVERSION D'URL GOOGLE DRIVE =====
class GoogleDriveConverter {
    static convertToDirectUrl(url) {
        if (!url) return '';
        
        // Patterns pour différents formats d'URL Google Drive
        const patterns = [
            /\/file\/d\/([a-zA-Z0-9-_]+)/,
            /id=([a-zA-Z0-9-_]+)/,
            /\/d\/([a-zA-Z0-9-_]+)/
        ];
        
        for (let pattern of patterns) {
            const match = url.match(pattern);
            if (match) {
                const fileId = match[1];
                return `https://drive.google.com/uc?export=view&id=${fileId}`;
            }
        }
        
        return url; // Retourner l'URL originale si aucun pattern ne correspond
    }
    
    static isValidGoogleDriveUrl(url) {
        if (!url) return false;
        return url.includes('drive.google.com') || url.includes('docs.google.com');
    }
}

// ===== INITIALISATION DE L'APPLICATION =====
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initialisation de l\'application...');
    
    // Charger les données sauvegardées
    loadSavedData();
    
    // Initialiser l'interface
    initializeInterface();
    
    // Configurer les événements
    setupEventListeners();
    
    // Démarrer la sauvegarde automatique
    startAutoSave();
    
    console.log('✅ Application initialisée avec succès');
});

// ===== CHARGEMENT DES DONNÉES SAUVEGARDÉES =====
function loadSavedData() {
    console.log('📂 Chargement des données sauvegardées...');
    
    // Charger les adhérents
    const savedAdherents = DataPersistence.load('adherents');
    if (savedAdherents && Array.isArray(savedAdherents)) {
        adherents = savedAdherents.map(adherent => {
            // Nettoyer la date de naissance
            if (adherent.dateNaissance) {
                const cleanedDate = DateValidator.cleanDate(adherent.dateNaissance);
                adherent.dateNaissance = cleanedDate || '';
            }
            return adherent;
        });
    }
    
    // Charger les documents avec validation complète
    const savedDocuments = DataPersistence.load('documents');
    if (savedDocuments && Array.isArray(savedDocuments)) {
        documents = savedDocuments.map(doc => {
            // Utiliser la méthode de validation complète
            return DocumentClassifier.validateAndFixDocument(doc);
        });
        
        // Nettoyer tous les documents pour éliminer les dates invalides
        documents = DocumentClassifier.validateAllDocuments(documents);
        
        console.log('🔧 Documents après nettoyage:', documents.length);
        
        // Sauvegarder les documents nettoyés
        DataPersistence.save('documents', documents);
    }
    
    // Charger les médias
    photos = DataPersistence.load('photos') || [];
    videos = DataPersistence.load('videos') || [];
    
    // Charger l'histoire
    history = DataPersistence.load('history') || '';
    
    // Charger le logo
    const savedLogo = DataPersistence.load('logo');
    if (savedLogo) {
        displayLogo(savedLogo);
    }
    
    console.log(`📊 Données chargées: ${adherents.length} adhérents, ${documents.length} documents, ${photos.length} photos, ${videos.length} vidéos`);
}

// ===== INITIALISATION DE L'INTERFACE =====
function initializeInterface() {
    // Masquer tous les onglets sauf Accueil
    hideAllTabs();
    
    // Afficher le bouton d'ajout de logo pour les admins
    updateLogoInterface();
    
    // Mettre à jour l'affichage de l'histoire
    updateHistoryDisplay();
    
    // Mettre à jour les statistiques
    updateStatistics();
}

// ===== CONFIGURATION DES ÉVÉNEMENTS =====
function setupEventListeners() {
    // Formulaire de connexion
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    
    // Formulaire de logo
    document.getElementById('logoForm').addEventListener('submit', handleLogoUpload);
    
    // Formulaire d'adhérent
    document.getElementById('adherentForm').addEventListener('submit', handleAdherentSubmit);
    
    // Formulaire de document
    document.getElementById('documentForm').addEventListener('submit', handleDocumentSubmit);
    
    // Formulaire de média
    document.getElementById('mediaForm').addEventListener('submit', handleMediaSubmit);
    
    // Formulaire d'import
    document.getElementById('importForm').addEventListener('submit', handleImport);
}

// ===== GESTION DE LA CONNEXION =====
function handleLogin(event) {
    event.preventDefault();
    
    const matricule = document.getElementById('loginMatricule').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    
    // Vérifier les identifiants administrateur
    if (matricule === 'B731' && password === '05051955') {
        currentUser = {
            matricule: 'B731',
            nom: 'Administrateur',
            prenom: 'Système',
            grade: 'ADMIN',
            accessLevel: 4
        };
        
        console.log('✅ Connexion administrateur réussie');
        showSuccessMessage('Connexion administrateur réussie');
        closeLoginModal();
        updateUserInterface();
        return;
    }
    
    // Vérifier les identifiants des adhérents
    const adherent = adherents.find(a => a.matricule === matricule);
    
    if (!adherent) {
        showErrorMessage('Matricule incorrect');
        return;
    }
    
    // Convertir la date de naissance en format DDMMYYYY pour la comparaison
    const cleanedDate = DateValidator.cleanDate(adherent.dateNaissance);
    if (!cleanedDate) {
        showErrorMessage('Date de naissance invalide dans les données');
        return;
    }
    
    const [day, month, year] = cleanedDate.split('/');
    const expectedPassword = `${day}${month}${year}`;
    
    if (password !== expectedPassword) {
        showErrorMessage('Date de naissance incorrecte');
        return;
    }
    
    currentUser = {
        ...adherent,
        accessLevel: parseInt(adherent.grade)
    };
    
    console.log(`✅ Connexion réussie pour: ${adherent.prenom} ${adherent.nom} (Grade: ${adherent.grade})`);
    showSuccessMessage(`Bienvenue ${adherent.prenom} ${adherent.nom}`);
    closeLoginModal();
    updateUserInterface();
}

// ===== MISE À JOUR DE L'INTERFACE UTILISATEUR =====
function updateUserInterface() {
    if (!currentUser) {
        // Utilisateur non connecté
        document.getElementById('loginBtn').style.display = 'block';
        document.getElementById('logoutBtn').style.display = 'none';
        document.getElementById('addLogoBtn').style.display = 'none';
        hideAllTabs();
        disableAllCards();
        return;
    }
    
    // Utilisateur connecté
    document.getElementById('loginBtn').style.display = 'none';
    document.getElementById('logoutBtn').style.display = 'block';
    
    // Afficher les onglets selon le niveau d'accès
    showTabsForUser();
    
    // Activer les cartes selon le niveau d'accès
    enableCardsForUser();
    
    // Afficher les boutons d'administration si admin
    if (currentUser.accessLevel === 4) {
        document.getElementById('addLogoBtn').style.display = 'block';
        document.getElementById('editHistoryBtn').style.display = 'block';
        document.getElementById('addMediaBtn').style.display = 'block';
    }
    
    // Mettre à jour les listes
    updateAdherentsList();
    updateDocumentsList();
    updateMediaLists();
}

// ===== GESTION DES ONGLETS =====
function showTab(tabName) {
    // Masquer tous les contenus
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Désactiver tous les onglets
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Activer l'onglet et le contenu sélectionnés
    document.getElementById(`${tabName}Tab`).classList.add('active');
    document.getElementById(`${tabName}Content`).classList.add('active');
    
    // Charger le contenu spécifique si nécessaire
    if (tabName === 'administration') {
        updateAdherentsList();
        updateDocumentsList();
        updateStatistics();
    } else if (tabName === 'medias') {
        updateMediaLists();
    }
    
    console.log(`📄 Affichage onglet: ${tabName}`);
}

function showTabsForUser() {
    const tabs = ['apprentiTab', 'compagnonTab', 'maitreTab', 'histoireTab', 'mediasTab', 'administrationTab'];
    
    tabs.forEach(tabId => {
        document.getElementById(tabId).style.display = 'none';
    });
    
    if (!currentUser) return;
    
    const level = currentUser.accessLevel;
    
    // Afficher les onglets selon le niveau
    if (level >= 1) {
        document.getElementById('apprentiTab').style.display = 'block';
        document.getElementById('histoireTab').style.display = 'block';
        document.getElementById('mediasTab').style.display = 'block';
    }
    
    if (level >= 2) {
        document.getElementById('compagnonTab').style.display = 'block';
    }
    
    if (level >= 3) {
        document.getElementById('maitreTab').style.display = 'block';
    }
    
    if (level === 4) {
        document.getElementById('administrationTab').style.display = 'block';
    }
}

function hideAllTabs() {
    const tabs = ['apprentiTab', 'compagnonTab', 'maitreTab', 'histoireTab', 'mediasTab', 'administrationTab'];
    tabs.forEach(tabId => {
        document.getElementById(tabId).style.display = 'none';
    });
}

// ===== GESTION DES CARTES =====
function enableCardsForUser() {
    const cards = ['apprentiCard', 'compagnonCard', 'maitreCard'];
    
    // Désactiver toutes les cartes d'abord
    cards.forEach(cardId => {
        const card = document.getElementById(cardId);
        card.classList.add('disabled');
        card.style.pointerEvents = 'none';
    });
    
    if (!currentUser) return;
    
    const level = currentUser.accessLevel;
    
    // Activer les cartes selon le niveau
    if (level >= 1) {
        const apprentiCard = document.getElementById('apprentiCard');
        apprentiCard.classList.remove('disabled');
        apprentiCard.style.pointerEvents = 'auto';
    }
    
    if (level >= 2) {
        const compagnonCard = document.getElementById('compagnonCard');
        compagnonCard.classList.remove('disabled');
        compagnonCard.style.pointerEvents = 'auto';
    }
    
    if (level >= 3 || level === 4) {
        const maitreCard = document.getElementById('maitreCard');
        maitreCard.classList.remove('disabled');
        maitreCard.style.pointerEvents = 'auto';
    }
}

function disableAllCards() {
    const cards = ['apprentiCard', 'compagnonCard', 'maitreCard'];
    cards.forEach(cardId => {
        const card = document.getElementById(cardId);
        card.classList.add('disabled');
        card.style.pointerEvents = 'none';
    });
}

// ===== AFFICHAGE DES DOCUMENTS PAR CATÉGORIE =====
function showCategoryDocuments(degree, category) {
    if (!currentUser) {
        showErrorMessage('Vous devez être connecté pour accéder aux documents');
        return;
    }
    
    // Vérifier les permissions
    const requiredLevel = degree === 'apprenti' ? 1 : degree === 'compagnon' ? 2 : 3;
    if (currentUser.accessLevel < requiredLevel && currentUser.accessLevel !== 4) {
        showErrorMessage('Vous n\'avez pas accès à cette section');
        return;
    }
    
    // Afficher la section des documents de catégorie
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById('categoryDocumentsContent').classList.add('active');
    
    // Mettre à jour le titre
    const title = DocumentClassifier.getCategoryTitle(category);
    document.getElementById('categoryTitle').textContent = title;
    
    // Charger les documents
    loadCategoryDocuments(category, currentUser.accessLevel);
}

function loadCategoryDocuments(category, userLevel) {
    const container = document.getElementById('categoryDocumentsList');
    
    console.log(`🔍 Chargement catégorie: ${category}, niveau: ${userLevel}`);
    
    if (category === 'adherents') {
        // Afficher la liste des adhérents
        loadAdherentsForCategory(container, userLevel);
        return;
    }
    
    // Filtrer les documents par catégorie
    const filteredDocs = DocumentClassifier.filterDocumentsByCategory(documents, category, userLevel);
    
    if (filteredDocs.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-8">Aucun document disponible dans cette catégorie.</p>';
        return;
    }
    
    // Générer le HTML des documents
    const html = filteredDocs.map(doc => {
        // Nettoyer la date avant affichage
        const formattedDate = DateValidator.formatDate(doc.date);
        const directUrl = GoogleDriveConverter.convertToDirectUrl(doc.url);
        
        // S'assurer que le type est défini
        const docType = doc.type && doc.type !== 'undefined' && doc.type !== 'null' ? doc.type : 'Non défini';
        
        return `
            <div class="document-item">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <h4 class="font-semibold text-gray-900">${doc.nom || 'Document sans titre'}</h4>
                        <p class="text-sm text-gray-600">Type: ${docType}</p>
                        ${doc.conferencier ? `<p class="text-sm text-gray-600">Conférencier: ${doc.conferencier}</p>` : ''}
                        <p class="text-sm text-gray-500">Date: ${formattedDate}</p>
                        <p class="text-sm text-gray-400">Niveau: ${doc.accessLevel}${doc.accessLevel === 1 ? 'er' : 'ème'} Degré</p>
                    </div>
                    <div class="flex space-x-2">
                        <a href="${directUrl}" target="_blank" class="btn-small btn-primary">
                            <i data-lucide="external-link" class="h-3 w-3 inline mr-1"></i>
                            Consulter
                        </a>
                        ${currentUser && currentUser.accessLevel === 4 ? `
                            <button onclick="openDocumentModal('${doc.id}')" class="btn-small btn-edit">
                                <i data-lucide="edit" class="h-3 w-3 inline mr-1"></i>
                                Modifier
                            </button>
                            <button onclick="deleteDocument('${doc.id}')" class="btn-small btn-delete">
                                <i data-lucide="trash-2" class="h-3 w-3 inline mr-1"></i>
                                Supprimer
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = html;
    
    // Réinitialiser les icônes Lucide
    lucide.createIcons();
    
    console.log(`✅ Affichage terminé: ${filteredDocs.length} documents`);
}

function loadAdherentsForCategory(container, userLevel) {
    // Filtrer les adhérents selon le niveau d'accès
    const filteredAdherents = adherents.filter(adherent => {
        const adherentLevel = parseInt(adherent.grade);
        return adherentLevel <= userLevel || userLevel === 4;
    });
    
    if (filteredAdherents.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-8">Aucun adhérent disponible.</p>';
        return;
    }
    
    // Générer le HTML des adhérents
    const html = filteredAdherents.map(adherent => {
        const gradeText = adherent.grade === '1' ? '1er Degré' : adherent.grade === '2' ? '2ème Degré' : '3ème Degré';
        
        return `
            <div class="document-item">
                <div class="flex justify-between items-start">
                    <div class="flex-1">
                        <h4 class="font-semibold text-gray-900">${adherent.prenom} ${adherent.nom}</h4>
                        <p class="text-sm text-gray-600">Matricule: ${adherent.matricule}</p>
                        <p class="text-sm text-gray-600">Grade: ${gradeText}</p>
                        ${adherent.email ? `<p class="text-sm text-gray-500">Email: <a href="mailto:${adherent.email}" class="text-blue-600 hover:underline">${adherent.email}</a></p>` : ''}
                        ${adherent.portable ? `<p class="text-sm text-gray-500">Portable: ${adherent.portable}</p>` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = html;
}

// ===== GESTION DES ADHÉRENTS =====
function openAdherentModal(adherentId = null) {
    const modal = document.getElementById('adherentModal');
    const title = document.getElementById('adherentModalTitle');
    const form = document.getElementById('adherentForm');
    
    if (adherentId) {
        // Mode édition
        const adherent = adherents.find(a => a.id === adherentId);
        if (adherent) {
            title.textContent = 'Modifier l\'Adhérent';
            document.getElementById('adherentNom').value = adherent.nom;
            document.getElementById('adherentPrenom').value = adherent.prenom;
            document.getElementById('adherentMatricule').value = adherent.matricule;
            document.getElementById('adherentGrade').value = adherent.grade;
            document.getElementById('adherentDateNaissance').value = adherent.dateNaissance;
            document.getElementById('adherentPortable').value = adherent.portable || '';
            document.getElementById('adherentEmail').value = adherent.email || '';
            form.dataset.editId = adherentId;
        }
    } else {
        // Mode création
        title.textContent = 'Ajouter un Adhérent';
        form.reset();
        delete form.dataset.editId;
    }
    
    modal.classList.add('active');
}

function closeAdherentModal() {
    document.getElementById('adherentModal').classList.remove('active');
}

function handleAdherentSubmit(event) {
    event.preventDefault();
    
    const form = event.target;
    const editId = form.dataset.editId;
    
    // Récupérer les données du formulaire
    const adherentData = {
        nom: document.getElementById('adherentNom').value.trim(),
        prenom: document.getElementById('adherentPrenom').value.trim(),
        matricule: document.getElementById('adherentMatricule').value.trim(),
        grade: document.getElementById('adherentGrade').value,
        dateNaissance: document.getElementById('adherentDateNaissance').value.trim(),
        portable: document.getElementById('adherentPortable').value.trim(),
        email: document.getElementById('adherentEmail').value.trim()
    };
    
    // Valider les données
    if (!adherentData.nom || !adherentData.prenom || !adherentData.matricule || !adherentData.grade || !adherentData.dateNaissance) {
        showErrorMessage('Veuillez remplir tous les champs obligatoires');
        return;
    }
    
    // Valider la date de naissance
    const cleanedDate = DateValidator.cleanDate(adherentData.dateNaissance);
    if (!cleanedDate) {
        showErrorMessage('Format de date invalide. Utilisez DD/MM/YYYY');
        return;
    }
    adherentData.dateNaissance = cleanedDate;
    
    // Vérifier l'unicité du matricule
    const existingAdherent = adherents.find(a => a.matricule === adherentData.matricule && (!editId || a.id !== editId));
    if (existingAdherent) {
        showErrorMessage('Ce matricule existe déjà');
        return;
    }
    
    if (editId) {
        // Modifier l'adhérent existant
        const index = adherents.findIndex(a => a.id === editId);
        if (index !== -1) {
            adherents[index] = { ...adherents[index], ...adherentData };
            showSuccessMessage('Adhérent modifié avec succès');
        }
    } else {
        // Ajouter un nouvel adhérent
        adherentData.id = Date.now().toString();
        adherents.push(adherentData);
        showSuccessMessage('Adhérent ajouté avec succès');
    }
    
    // Sauvegarder et mettre à jour l'affichage
    DataPersistence.save('adherents', adherents);
    updateAdherentsList();
    updateStatistics();
    closeAdherentModal();
}

function deleteAdherent(adherentId) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet adhérent ?')) {
        adherents = adherents.filter(a => a.id !== adherentId);
        DataPersistence.save('adherents', adherents);
        updateAdherentsList();
        updateStatistics();
        showSuccessMessage('Adhérent supprimé avec succès');
    }
}

function updateAdherentsList() {
    const container = document.getElementById('adherentsList');
    
    if (adherents.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-4">Aucun adhérent enregistré.</p>';
        return;
    }
    
    const html = `
        <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
                <tr>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nom</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Matricule</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
                ${adherents.map(adherent => {
                    const gradeText = adherent.grade === '1' ? '1er Degré' : adherent.grade === '2' ? '2ème Degré' : '3ème Degré';
                    return `
                        <tr>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <div class="text-sm font-medium text-gray-900">${adherent.prenom} ${adherent.nom}</div>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${adherent.matricule}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${gradeText}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                ${adherent.email ? `<a href="mailto:${adherent.email}" class="text-blue-600 hover:underline">${adherent.email}</a>` : '-'}
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                <button onclick="openAdherentModal('${adherent.id}')" class="btn-small btn-edit">
                                    <i data-lucide="edit" class="h-3 w-3 inline mr-1"></i>
                                    Modifier
                                </button>
                                <button onclick="deleteAdherent('${adherent.id}')" class="btn-small btn-delete">
                                    <i data-lucide="trash-2" class="h-3 w-3 inline mr-1"></i>
                                    Supprimer
                                </button>
                            </td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
    
    container.innerHTML = html;
    lucide.createIcons();
}

// ===== GESTION DES DOCUMENTS =====
function openDocumentModal(documentId = null) {
    const modal = document.getElementById('documentModal');
    const title = document.getElementById('documentModalTitle');
    const form = document.getElementById('documentForm');
    
    if (documentId) {
        // Mode édition
        const document = documents.find(d => d.id === documentId);
        if (document) {
            title.textContent = 'Modifier le Document';
            document.getElementById('documentNom').value = document.nom;
            document.getElementById('documentType').value = document.type;
            document.getElementById('documentAccessLevel').value = document.accessLevel;
            document.getElementById('documentConferencier').value = document.conferencier || '';
            document.getElementById('documentDate').value = document.date || '';
            document.getElementById('documentUrl').value = document.url;
            form.dataset.editId = documentId;
        }
    } else {
        // Mode création
        title.textContent = 'Ajouter un Document';
        form.reset();
        delete form.dataset.editId;
    }
    
    modal.classList.add('active');
}

function closeDocumentModal() {
    document.getElementById('documentModal').classList.remove('active');
}

function handleDocumentSubmit(event) {
    event.preventDefault();
    
    const form = event.target;
    const editId = form.dataset.editId;
    
    // Récupérer les données du formulaire
    const documentData = {
        nom: document.getElementById('documentNom').value.trim(),
        type: document.getElementById('documentType').value,
        accessLevel: parseInt(document.getElementById('documentAccessLevel').value),
        conferencier: document.getElementById('documentConferencier').value.trim(),
        date: document.getElementById('documentDate').value.trim(),
        url: document.getElementById('documentUrl').value.trim()
    };
    
    // Valider les données
    if (!documentData.nom || !documentData.type || !documentData.accessLevel || !documentData.url) {
        showErrorMessage('Veuillez remplir tous les champs obligatoires');
        return;
    }
    
    // Valider l'URL Google Drive
    if (!GoogleDriveConverter.isValidGoogleDriveUrl(documentData.url)) {
        showErrorMessage('Veuillez entrer une URL Google Drive valide');
        return;
    }
    
    // Nettoyer la date si fournie
    if (documentData.date) {
        const cleanedDate = DateValidator.cleanDate(documentData.date);
        if (cleanedDate) {
            documentData.date = cleanedDate;
        } else {
            showErrorMessage('Format de date invalide. Utilisez DD/MM/YYYY');
            return;
        }
    }
    
    // Calculer la catégorie
    documentData.category = DocumentClassifier.mapTypeToCategory(documentData.type, documentData.accessLevel);
    
    if (editId) {
        // Modifier le document existant
        const index = documents.findIndex(d => d.id === editId);
        if (index !== -1) {
            documents[index] = { ...documents[index], ...documentData };
            showSuccessMessage('Document modifié avec succès');
        }
    } else {
        // Ajouter un nouveau document
        documentData.id = Date.now().toString();
        documents.push(documentData);
        showSuccessMessage('Document ajouté avec succès');
    }
    
    // Sauvegarder et mettre à jour l'affichage
    DataPersistence.save('documents', documents);
    updateDocumentsList();
    updateStatistics();
    closeDocumentModal();
}

function deleteDocument(documentId) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) {
        documents = documents.filter(d => d.id !== documentId);
        DataPersistence.save('documents', documents);
        updateDocumentsList();
        updateStatistics();
        showSuccessMessage('Document supprimé avec succès');
    }
}

function updateDocumentsList() {
    const container = document.getElementById('documentsList');
    
    if (documents.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-4">Aucun document enregistré.</p>';
        return;
    }
    
    const html = `
        <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
                <tr>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nom</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Niveau</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                    <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
                ${documents.map(doc => {
                    const levelText = doc.accessLevel === 1 ? '1er Degré' : doc.accessLevel === 2 ? '2ème Degré' : '3ème Degré';
                    const formattedDate = DateValidator.formatDate(doc.date);
                    const directUrl = GoogleDriveConverter.convertToDirectUrl(doc.url);
                    
                    return `
                        <tr>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <div class="text-sm font-medium text-gray-900">${doc.nom}</div>
                                ${doc.conferencier ? `<div class="text-sm text-gray-500">${doc.conferencier}</div>` : ''}
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${doc.type}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${levelText}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${formattedDate}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                                <a href="${directUrl}" target="_blank" class="btn-small btn-primary">
                                    <i data-lucide="external-link" class="h-3 w-3 inline mr-1"></i>
                                    Voir
                                </a>
                                ${currentUser && currentUser.accessLevel === 4 ? `
                                    <button onclick="openDocumentModal('${doc.id}')" class="btn-small btn-edit">
                                        <i data-lucide="edit" class="h-3 w-3 inline mr-1"></i>
                                        Modifier
                                    </button>
                                    <button onclick="deleteDocument('${doc.id}')" class="btn-small btn-delete">
                                        <i data-lucide="trash-2" class="h-3 w-3 inline mr-1"></i>
                                        Supprimer
                                    </button>
                                ` : ''}
                            </td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
    
    container.innerHTML = html;
    lucide.createIcons();
}

// ===== GESTION DES MÉDIAS =====
function openMediaModal(mediaId = null, mediaType = null) {
    const modal = document.getElementById('mediaModal');
    const title = document.getElementById('mediaModalTitle');
    const form = document.getElementById('mediaForm');
    
    if (mediaId) {
        // Mode édition
        const allMedia = [...photos, ...videos];
        const media = allMedia.find(m => m.id === mediaId);
        if (media) {
            title.textContent = 'Modifier le Média';
            document.getElementById('mediaType').value = media.type;
            document.getElementById('mediaTitle').value = media.title;
            document.getElementById('mediaUrl').value = media.url;
            document.getElementById('mediaDescription').value = media.description || '';
            form.dataset.editId = mediaId;
        }
    } else {
        // Mode création
        title.textContent = 'Ajouter un Média';
        form.reset();
        if (mediaType) {
            document.getElementById('mediaType').value = mediaType;
        }
        delete form.dataset.editId;
    }
    
    modal.classList.add('active');
}

function closeMediaModal() {
    document.getElementById('mediaModal').classList.remove('active');
}

function handleMediaSubmit(event) {
    event.preventDefault();
    
    const form = event.target;
    const editId = form.dataset.editId;
    
    // Récupérer les données du formulaire
    const mediaData = {
        type: document.getElementById('mediaType').value,
        title: document.getElementById('mediaTitle').value.trim(),
        url: document.getElementById('mediaUrl').value.trim(),
        description: document.getElementById('mediaDescription').value.trim()
    };
    
    // Valider les données
    if (!mediaData.type || !mediaData.title || !mediaData.url) {
        showErrorMessage('Veuillez remplir tous les champs obligatoires');
        return;
    }
    
    // Valider l'URL Google Drive
    if (!GoogleDriveConverter.isValidGoogleDriveUrl(mediaData.url)) {
        showErrorMessage('Veuillez entrer une URL Google Drive valide');
        return;
    }
    
    if (editId) {
        // Modifier le média existant
        const photoIndex = photos.findIndex(p => p.id === editId);
        const videoIndex = videos.findIndex(v => v.id === editId);
        
        if (photoIndex !== -1) {
            photos[photoIndex] = { ...photos[photoIndex], ...mediaData };
            DataPersistence.save('photos', photos);
        } else if (videoIndex !== -1) {
            videos[videoIndex] = { ...videos[videoIndex], ...mediaData };
            DataPersistence.save('videos', videos);
        }
        
        showSuccessMessage('Média modifié avec succès');
    } else {
        // Ajouter un nouveau média
        mediaData.id = Date.now().toString();
        
        if (mediaData.type === 'photo') {
            photos.push(mediaData);
            DataPersistence.save('photos', photos);
        } else {
            videos.push(mediaData);
            DataPersistence.save('videos', videos);
        }
        
        showSuccessMessage('Média ajouté avec succès');
    }
    
    // Mettre à jour l'affichage
    updateMediaLists();
    updateStatistics();
    closeMediaModal();
}

function deleteMedia(mediaId, mediaType) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce média ?')) {
        if (mediaType === 'photo') {
            photos = photos.filter(p => p.id !== mediaId);
            DataPersistence.save('photos', photos);
        } else {
            videos = videos.filter(v => v.id !== mediaId);
            DataPersistence.save('videos', videos);
        }
        
        updateMediaLists();
        updateStatistics();
        showSuccessMessage('Média supprimé avec succès');
    }
}

function updateMediaLists() {
    updatePhotosList();
    updateVideosList();
}

function updatePhotosList() {
    const container = document.getElementById('photosList');
    
    if (photos.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-8 col-span-full">Aucune photo disponible.</p>';
        return;
    }
    
    const html = photos.map(photo => {
        const directUrl = GoogleDriveConverter.convertToDirectUrl(photo.url);
        
        return `
            <div class="media-item">
                <h4 class="font-semibold text-gray-900 mb-2">${photo.title}</h4>
                ${photo.description ? `<p class="text-sm text-gray-600 mb-3">${photo.description}</p>` : ''}
                <div class="flex justify-between items-center">
                    <a href="${directUrl}" target="_blank" class="btn-small btn-primary">
                        <i data-lucide="external-link" class="h-3 w-3 inline mr-1"></i>
                        Voir la photo
                    </a>
                    ${currentUser && currentUser.accessLevel === 4 ? `
                        <div class="space-x-2">
                            <button onclick="openMediaModal('${photo.id}')" class="btn-small btn-edit">
                                <i data-lucide="edit" class="h-3 w-3 inline mr-1"></i>
                                Modifier
                            </button>
                            <button onclick="deleteMedia('${photo.id}', 'photo')" class="btn-small btn-delete">
                                <i data-lucide="trash-2" class="h-3 w-3 inline mr-1"></i>
                                Supprimer
                            </button>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = html;
    lucide.createIcons();
}

function updateVideosList() {
    const container = document.getElementById('videosList');
    
    if (videos.length === 0) {
        container.innerHTML = '<p class="text-gray-500 text-center py-8 col-span-full">Aucune vidéo disponible.</p>';
        return;
    }
    
    const html = videos.map(video => {
        const directUrl = GoogleDriveConverter.convertToDirectUrl(video.url);
        
        return `
            <div class="media-item">
                <h4 class="font-semibold text-gray-900 mb-2">${video.title}</h4>
                ${video.description ? `<p class="text-sm text-gray-600 mb-3">${video.description}</p>` : ''}
                <div class="flex justify-between items-center">
                    <a href="${directUrl}" target="_blank" class="btn-small btn-primary">
                        <i data-lucide="play" class="h-3 w-3 inline mr-1"></i>
                        Voir la vidéo
                    </a>
                    ${currentUser && currentUser.accessLevel === 4 ? `
                        <div class="space-x-2">
                            <button onclick="openMediaModal('${video.id}')" class="btn-small btn-edit">
                                <i data-lucide="edit" class="h-3 w-3 inline mr-1"></i>
                                Modifier
                            </button>
                            <button onclick="deleteMedia('${video.id}', 'video')" class="btn-small btn-delete">
                                <i data-lucide="trash-2" class="h-3 w-3 inline mr-1"></i>
                                Supprimer
                            </button>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
    
    container.innerHTML = html;
    lucide.createIcons();
}

// ===== GESTION DE L'HISTOIRE =====
function editHistory() {
    document.getElementById('historyDisplay').style.display = 'none';
    document.getElementById('historyEditor').style.display = 'block';
    document.getElementById('historyActions').style.display = 'block';
    document.getElementById('editHistoryBtn').style.display = 'none';
    
    // Charger le contenu actuel dans l'éditeur
    document.getElementById('historyEditor').value = history;
}

function saveHistory() {
    const newHistory = document.getElementById('historyEditor').value.trim();
    history = newHistory;
    
    // Sauvegarder
    DataPersistence.save('history', history);
    
    // Mettre à jour l'affichage
    updateHistoryDisplay();
    cancelEditHistory();
    
    showSuccessMessage('Histoire sauvegardée avec succès');
}

function cancelEditHistory() {
    document.getElementById('historyDisplay').style.display = 'block';
    document.getElementById('historyEditor').style.display = 'none';
    document.getElementById('historyActions').style.display = 'none';
    document.getElementById('editHistoryBtn').style.display = 'block';
}

function updateHistoryDisplay() {
    const display = document.getElementById('historyDisplay');
    
    if (history) {
        // Convertir les retours à la ligne en paragraphes
        const formattedHistory = history.split('\n').map(paragraph => 
            paragraph.trim() ? `<p class="mb-4">${paragraph.trim()}</p>` : ''
        ).join('');
        
        display.innerHTML = formattedHistory || '<p class="text-gray-600">L\'histoire de la Loge sera rédigée ici...</p>';
    } else {
        display.innerHTML = '<p class="text-gray-600">L\'histoire de la Loge sera rédigée ici...</p>';
    }
}

// ===== GESTION DU LOGO =====
function openLogoModal() {
    const modal = document.getElementById('logoModal');
    const currentLogo = DataPersistence.load('logo');
    
    if (currentLogo) {
        document.getElementById('logoUrl').value = currentLogo;
    }
    
    modal.classList.add('active');
}

function closeLogoModal() {
    document.getElementById('logoModal').classList.remove('active');
}

function handleLogoUpload(event) {
    event.preventDefault();
    
    const logoUrl = document.getElementById('logoUrl').value.trim();
    
    if (!logoUrl) {
        showErrorMessage('Veuillez entrer une URL pour le logo');
        return;
    }
    
    if (!GoogleDriveConverter.isValidGoogleDriveUrl(logoUrl)) {
        showErrorMessage('Veuillez entrer une URL Google Drive valide');
        return;
    }
    
    // Sauvegarder l'URL du logo
    DataPersistence.save('logo', logoUrl);
    
    // Afficher le logo
    displayLogo(logoUrl);
    
    closeLogoModal();
    showSuccessMessage('Logo mis à jour avec succès');
}

function displayLogo(logoUrl) {
    const logoImg = document.getElementById('logoImg');
    const directUrl = GoogleDriveConverter.convertToDirectUrl(logoUrl);
    
    logoImg.src = directUrl;
    logoImg.style.display = 'block';
    logoImg.classList.remove('hidden');
}

function updateLogoInterface() {
    const savedLogo = DataPersistence.load('logo');
    if (savedLogo) {
        displayLogo(savedLogo);
    }
}

// ===== GESTION DE L'IMPORT =====
function openImportModal(type) {
    const modal = document.getElementById('importModal');
    const title = document.getElementById('importModalTitle');
    const typeSpan = document.getElementById('importType');
    const formatDiv = document.getElementById('importFormat');
    
    title.textContent = `Importer des ${type}`;
    typeSpan.textContent = type;
    
    if (type === 'adherents') {
        formatDiv.innerHTML = `
            <p><strong>Colonnes requises (dans l'ordre) :</strong></p>
            <p>Nom, Prénom, Matricule, Grade, Date de naissance, Portable, Email</p>
            <p><strong>Format date :</strong> DD/MM/YYYY (ex: 15/03/1980)</p>
            <p><strong>Grade :</strong> 1, 2 ou 3</p>
        `;
    } else {
        formatDiv.innerHTML = `
            <p><strong>Colonnes requises (dans l'ordre) :</strong></p>
            <p>Nom, Niveau d'accès, Type, Conférencier, Date, Lien</p>
            <p><strong>Format date :</strong> DD/MM/YYYY (ex: 15/03/2024)</p>
            <p><strong>Niveau d'accès :</strong> 1, 2 ou 3</p>
            <p><strong>Type :</strong> Planche d'apprenti, Planche de compagnon, Planche de maître, Planche tracée, Mot de l'orateur, Rituel</p>
        `;
    }
    
    modal.dataset.importType = type;
    modal.classList.add('active');
}

function closeImportModal() {
    document.getElementById('importModal').classList.remove('active');
    document.getElementById('importForm').reset();
}

function handleImport(event) {
    event.preventDefault();
    
    const modal = document.getElementById('importModal');
    const type = modal.dataset.importType;
    const fileInput = document.getElementById('importFile');
    const file = fileInput.files[0];
    
    if (!file) {
        showErrorMessage('Veuillez sélectionner un fichier');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const csv = e.target.result;
        
        if (type === 'adherents') {
            importAdherents(csv);
        } else {
            importDocuments(csv);
        }
    };
    
    reader.readAsText(file);
}

function importAdherents(csv) {
    const lines = csv.split('\n').filter(line => line.trim());
    const errors = [];
    let imported = 0;
    
    // Ignorer la première ligne si c'est un en-tête
    const startIndex = lines[0].toLowerCase().includes('nom') ? 1 : 0;
    
    for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const columns = line.split(',').map(col => col.trim().replace(/"/g, ''));
        
        if (columns.length < 5) {
            errors.push(`Ligne ${i + 1}: Nombre de colonnes insuffisant`);
            continue;
        }
        
        const [nom, prenom, matricule, grade, dateNaissance, portable, email] = columns;
        
        // Valider les champs obligatoires
        if (!nom || !prenom || !matricule || !grade || !dateNaissance) {
            errors.push(`Ligne ${i + 1}: Champs obligatoires manquants`);
            continue;
        }
        
        // Valider le grade
        if (!['1', '2', '3'].includes(grade)) {
            errors.push(`Ligne ${i + 1}: Grade invalide (doit être 1, 2 ou 3)`);
            continue;
        }
        
        // Valider la date de naissance
        const cleanedDate = DateValidator.cleanDate(dateNaissance);
        if (!cleanedDate) {
            errors.push(`Ligne ${i + 1}: Format de date invalide`);
            continue;
        }
        
        // Vérifier l'unicité du matricule
        if (adherents.find(a => a.matricule === matricule)) {
            errors.push(`Ligne ${i + 1}: Matricule ${matricule} déjà existant`);
            continue;
        }
        
        // Ajouter l'adhérent
        const adherent = {
            id: Date.now().toString() + '_' + imported,
            nom,
            prenom,
            matricule,
            grade,
            dateNaissance: cleanedDate,
            portable: portable || '',
            email: email || ''
        };
        
        adherents.push(adherent);
        imported++;
    }
    
    // Sauvegarder et mettre à jour
    DataPersistence.save('adherents', adherents);
    updateAdherentsList();
    updateStatistics();
    closeImportModal();
    
    if (errors.length > 0) {
        console.warn('Erreurs d\'import:', errors);
        showErrorMessage(`Import terminé avec ${errors.length} erreurs. ${imported} adhérents importés.`);
    } else {
        showSuccessMessage(`${imported} adhérents importés avec succès`);
    }
}

function importDocuments(csv) {
    const lines = csv.split('\n').filter(line => line.trim());
    const errors = [];
    let imported = 0;
    
    console.log('📥 Début import documents, lignes:', lines.length);
    
    // Ignorer la première ligne si c'est un en-tête
    const startIndex = lines[0].toLowerCase().includes('nom') ? 1 : 0;
    
    for (let i = startIndex; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        console.log(`📄 Traitement ligne ${i + 1}: ${line}`);
        
        const columns = line.split(',').map(col => col.trim().replace(/"/g, ''));
        
        if (columns.length < 6) {
            errors.push(`Ligne ${i + 1}: Nombre de colonnes insuffisant (${columns.length}/6)`);
            console.warn(`❌ Ligne ${i + 1}: colonnes insuffisantes:`, columns);
            continue;
        }
        
        const [nom, niveauAcces, type, conferencier, date, lien] = columns;
        
        console.log(`📊 Données extraites: nom="${nom}", niveau="${niveauAcces}", type="${type}"`);
        
        // Valider les champs obligatoires
        if (!nom || !niveauAcces || !type || !lien) {
            errors.push(`Ligne ${i + 1}: Champs obligatoires manquants`);
            console.warn(`❌ Ligne ${i + 1}: champs manquants:`, { nom, niveauAcces, type, lien });
            continue;
        }
        
        // Valider le niveau d'accès
        const accessLevel = parseInt(niveauAcces);
        if (![1, 2, 3].includes(accessLevel)) {
            errors.push(`Ligne ${i + 1}: Niveau d'accès invalide (doit être 1, 2 ou 3)`);
            continue;
        }
        
        // Valider l'URL
        if (!GoogleDriveConverter.isValidGoogleDriveUrl(lien)) {
            errors.push(`Ligne ${i + 1}: URL Google Drive invalide`);
            continue;
        }
        
        // Valider et nettoyer la date si fournie
        let cleanedDate = '';
        if (date && date.trim()) {
            cleanedDate = DateValidator.cleanDate(date);
            if (!cleanedDate) {
                console.warn(`⚠️ Ligne ${i + 1}: Date invalide "${date}", utilisation de date vide`);
                cleanedDate = '';
            }
        }
        
        // Calculer la catégorie
        const category = DocumentClassifier.mapTypeToCategory(type, accessLevel);
        
        console.log(`✅ Document valide: catégorie="${category}", date="${cleanedDate}"`);
        
        // Ajouter le document
        const document = {
            id: Date.now().toString() + '_' + imported,
            nom: nom.trim(),
            type: type.trim(),
            accessLevel,
            conferencier: conferencier ? conferencier.trim() : '',
            date: cleanedDate,
            url: lien.trim(),
            category
        };
        
        documents.push(document);
        imported++;
    }
    
    // Nettoyer tous les documents après import
    documents = DocumentClassifier.validateAllDocuments(documents);
    
    // Sauvegarder et mettre à jour
    DataPersistence.save('documents', documents);
    updateDocumentsList();
    updateStatistics();
    closeImportModal();
    
    console.log(`📊 Import terminé: ${imported} documents importés, ${errors.length} erreurs`);
    
    if (errors.length > 0) {
        console.warn('Erreurs d\'import:', errors);
        showErrorMessage(`Import terminé avec ${errors.length} erreurs. ${imported} documents importés.`);
    } else {
        showSuccessMessage(`${imported} documents importés avec succès`);
    }
}

// ===== GESTION DES STATISTIQUES =====
function updateStatistics() {
    document.getElementById('statsAdherents').textContent = adherents.length;
    document.getElementById('statsDocuments').textContent = documents.length;
    document.getElementById('statsPhotos').textContent = photos.length;
    document.getElementById('statsVideos').textContent = videos.length;
}

// ===== SYSTÈME DE SAUVEGARDE AUTOMATIQUE =====
function startAutoSave() {
    setInterval(() => {
        if (adherents.length > 0) {
            DataPersistence.save('adherents', adherents);
        }
        if (documents.length > 0) {
            DataPersistence.save('documents', documents);
        }
        if (photos.length > 0) {
            DataPersistence.save('photos', photos);
        }
        if (videos.length > 0) {
            DataPersistence.save('videos', videos);
        }
        if (history) {
            DataPersistence.save('history', history);
        }
        
        console.log('💾 Sauvegarde automatique effectuée');
    }, 30000); // Toutes les 30 secondes
}

// ===== GESTION DES MESSAGES =====
function showSuccessMessage(message) {
    showMessage(message, 'success');
}

function showErrorMessage(message) {
    showMessage(message, 'error');
}

function showMessage(message, type) {
    // Créer l'élément de message
    const messageDiv = document.createElement('div');
    messageDiv.className = `alert alert-${type} fixed top-4 right-4 z-50 max-w-md`;
    messageDiv.innerHTML = `
        <div class="flex items-center">
            <i data-lucide="${type === 'success' ? 'check-circle' : 'alert-circle'}" class="h-5 w-5 mr-2"></i>
            <span>${message}</span>
        </div>
    `;
    
    // Ajouter au DOM
    document.body.appendChild(messageDiv);
    
    // Initialiser les icônes
    lucide.createIcons();
    
    // Supprimer après 5 secondes
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.parentNode.removeChild(messageDiv);
        }
    }, 5000);
}

// ===== GESTION DES MODALES =====
function openLoginModal() {
    document.getElementById('loginModal').classList.add('active');
}

function closeLoginModal() {
    document.getElementById('loginModal').classList.remove('active');
    document.getElementById('loginForm').reset();
}

// ===== DÉCONNEXION =====
function logout() {
    currentUser = null;
    updateUserInterface();
    showTab('accueil');
    showSuccessMessage('Déconnexion réussie');
}

// ===== FERMETURE DES MODALES AU CLIC EXTÉRIEUR =====
document.addEventListener('click', function(event) {
    const modals = document.querySelectorAll('.modal');
    modals.forEach(modal => {
        if (event.target === modal) {
            modal.classList.remove('active');
        }
    });
});

// ===== GESTION DES TOUCHES ÉCHAP =====
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const activeModal = document.querySelector('.modal.active');
        if (activeModal) {
            activeModal.classList.remove('active');
        }
    }
});

console.log('🎯 Application R.L731 "Etoile du Temple" chargée avec succès');