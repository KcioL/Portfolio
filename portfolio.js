/* --- NAVIGATION & MENU MOBILE --- */
const gestionMenu = () => {
    const burger = document.querySelector('.bouton-menu-mobile');
    const menu = document.querySelector('.menu-liens');
    const liensMenu = document.querySelectorAll('.menu-liens li');

    burger.addEventListener('click', () => {
        // Basculer le menu
        menu.classList.toggle('menu-ouvert');

        // Animation des liens
        liensMenu.forEach((lien, index) => {
            if (lien.style.animation) {
                lien.style.animation = '';
            } else {
                lien.style.animation = `animationApparitionLien 0.5s ease forwards ${index / 7 + 0.3}s`;
            }
        });

        // Animation du bouton burger (croix)
        burger.classList.toggle('animation-croix');
    });
}

/* --- GESTION DES MODALES (Projets) --- */
const gestionModales = () => {
    // toutes les cartes qui ont une fenêtre de détail (projets + PocketDeck)
    const cartesProjet = document.querySelectorAll('[data-id]');
    const boutonsFermer = document.querySelectorAll('.bouton-fermer');

    // Ouvrir la modale au clic sur une carte
    cartesProjet.forEach(carte => {
        carte.addEventListener('click', (e) => {
            
            // --- PROTECTION CLIC PDF ---
            // Si l'utilisateur clique sur le bouton PDF, on ne fait rien
            if (e.target.closest('.bouton-pdf, .bouton-telecharger')) {
                return; 
            }

            const idModale = carte.getAttribute('data-id');
            const modale = document.getElementById(idModale);
            if(modale) {
                modale.style.display = 'block';
                document.body.style.overflow = 'hidden'; // Bloque le scroll
            }
        });
    });

    // Fermer la modale au clic sur la croix (X)
    boutonsFermer.forEach(btn => {
        btn.addEventListener('click', () => {
            const modale = btn.closest('.fenetre-modale');
            modale.style.display = 'none';
            document.body.style.overflow = 'auto'; // Réactive le scroll
        });
    });

    // Fermer la modale si on clique en dehors (fond sombre)
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('fenetre-modale')) {
            e.target.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    });
}

/* --- APPARITION DES CARTES DE SITES AU DÉFILEMENT --- */
const gestionApparition = () => {
    const cartes = document.querySelectorAll('.carte-site, .carte-pocketdeck');
    if (!('IntersectionObserver' in window)) return; // vieux navigateur : cartes affichées directement

    const io = new IntersectionObserver((entrees) => {
        entrees.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.classList.add('visible');
            io.unobserve(e.target);
        });
    }, { threshold: 0.15 });

    cartes.forEach((carte) => {
        carte.classList.add('a-apparaitre');
        // une fois apparue, on enlève les classes pour que le survol ne garde pas le délai
        carte.addEventListener('transitionend', () => carte.classList.remove('a-apparaitre', 'visible'), { once: true });
        io.observe(carte);
    });
}

// Initialisation
gestionMenu();
gestionModales();
gestionApparition();

// Défilement doux (Smooth scrolling)
document.querySelectorAll('a[href^="#"]').forEach(ancre => {
    ancre.addEventListener('click', function (e) {
        e.preventDefault();
        const cibleId = this.getAttribute('href');
        const cibleElement = document.querySelector(cibleId);

        if (cibleElement) {
            cibleElement.scrollIntoView({ behavior: 'smooth' });
        }
        
        // Fermer le menu mobile si ouvert lors du clic sur un lien
        const menu = document.querySelector('.menu-liens');
        if(menu.classList.contains('menu-ouvert')){
            menu.classList.remove('menu-ouvert');
            const burger = document.querySelector('.bouton-menu-mobile');
            burger.classList.remove('animation-croix');
        }
    });
});

/* --- STATISTIQUES (tableau de bord, voir suivi.js) ---
   Compte les sections lues, les projets ouverts et les PDF téléchargés.
   Rien de personnel n'est envoyé : seulement des compteurs. */
const gestionStatistiques = () => {
    const suivi = (fn) => { try { if (window.suivi) fn(window.suivi); } catch (e) { /* jamais bloquant */ } };
    const dejaVu = new Set(); // chaque section ou projet n'est compté qu'une fois par visite de la page
    const compterPage = (nom) => { if (dejaVu.has(nom)) return; dejaVu.add(nom); suivi((s) => s.page(nom)); };
    // nom d'un PDF : « files/projet_vba.pdf » -> « projet-vba », « files/CV_2026.pdf » -> « cv »
    const nomPdf = (href) => {
        const f = (href || '').split('/').pop().replace(/\.pdf$/i, '').toLowerCase();
        return f.startsWith('cv') ? 'cv' : f.replace(/_/g, '-');
    };

    // Sections lues : comptées quand elles sont à moitié visibles à l'écran
    const sections = { home: 'accueil', about: 'a-propos', projects: 'projets', sites: 'sites', resume: 'cv', contact: 'contact' };
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entrees) => {
            entrees.forEach((e) => { if (e.isIntersecting && sections[e.target.id]) compterPage(sections[e.target.id]); });
        }, { threshold: 0.5 });
        Object.keys(sections).forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    }

    // Projet ouvert (fenêtre de détail) : compté comme une page à son nom
    document.querySelectorAll('.carte-projet').forEach((carte) => {
        carte.addEventListener('click', (e) => {
            if (e.target.closest('.bouton-pdf')) return;
            const pdf = carte.querySelector('.bouton-pdf');
            if (pdf) {
                const nom = nomPdf(pdf.getAttribute('href'));
                compterPage(nom);
                // « Les plus consultés » du tableau de bord : le projet avec son titre
                const titre = (carte.querySelector('h3, h4') || {}).textContent || nom;
                suivi((s) => s.contenu('projet', nom, titre.trim()));
            }
        });
    });

    // Boutons d'accueil « Voir mes projets » et « Me contacter »
    document.querySelectorAll('.bouton-neon[href^="#"]').forEach((b) => {
        b.addEventListener('click', () => suivi((s) => s.action(b.getAttribute('href') === '#contact' ? 'clic-contacter' : 'clic-voir-projets', 'accueil')));
    });

    // Clic vers un de mes sites
    document.querySelectorAll('.carte-site').forEach((lien) => {
        lien.addEventListener('click', () => {
            const nom = new URL(lien.href).pathname.split('/').filter(Boolean).pop() || 'site';
            suivi((s) => s.action('clic-site', nom.toLowerCase()));
        });
    });

    // PocketDeck n'a pas de PDF : on le compte à part
    const pocketdeck = document.querySelector('.carte-pocketdeck');
    if (pocketdeck) {
        pocketdeck.addEventListener('click', (e) => {
            if (e.target.closest('.bouton-telecharger')) return; // compté plus bas
            compterPage('pocketdeck');
            suivi((s) => s.contenu('projet', 'pocketdeck', 'PocketDeck'));
        });
    }

    // Téléchargements de PocketDeck (depuis la carte ou la fenêtre)
    document.querySelectorAll('.bouton-telecharger').forEach((lien) => {
        lien.addEventListener('click', () => {
            compterPage('pocketdeck');
            suivi((s) => s.action('telechargements', 'pocketdeck'));
        });
    });

    // PDF téléchargés (projets et CV)
    document.querySelectorAll('a[href$=".pdf"]').forEach((lien) => {
        lien.addEventListener('click', () => {
            const nom = nomPdf(lien.getAttribute('href'));
            compterPage(nom); // télécharger un projet, c'est aussi s'y intéresser : le projet compte comme vu
            suivi((s) => s.action('telechargements', nom));
        });
    });
};
gestionStatistiques();
