document.addEventListener('DOMContentLoaded', () => {
    // Gestion du scroll et des ancres
    setTimeout(() => {
        if (window.location.hash) {
            const target = document.querySelector(window.location.hash);
            if (target) {
                target.scrollIntoView();
            }
        }

        const observerOptions = {
            threshold: 0.3 // Déclenche l'animation quand 10% de l'élément est visible
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                } else {
                    entry.target.classList.remove('visible');
                }
            });
        }, observerOptions);

        document.querySelectorAll('.timeline-item').forEach(item => {
            observer.observe(item);
        });

        // Gestion du Carrousel Projets
        const carouselView = document.querySelector('.carousel-view');
        const prevBtn = document.querySelector('.prev-btn');
        const nextBtn = document.querySelector('.next-btn');
        const projectCards = document.querySelectorAll('.project-card');

        // Fonction pour masquer les boutons si le scroll n'est pas nécessaire
        const updateCarouselButtons = () => {
            if (carouselView && prevBtn && nextBtn) {
                // Petit délai pour laisser le temps au navigateur de recalculer la mise en page
                setTimeout(() => {
                    // On filtre manuellement pour être sûr de ne compter que les cartes visibles
                    const visibleCards = Array.from(carouselView.querySelectorAll('.project-card')).filter(card => !card.classList.contains('hidden'));

                    if (visibleCards.length <= 2) {
                        prevBtn.style.display = 'none';
                        nextBtn.style.display = 'none';
                    } else {
                        if (carouselView.scrollWidth > carouselView.clientWidth) {
                            prevBtn.style.display = 'flex';
                            nextBtn.style.display = 'flex';
                        } else {
                            prevBtn.style.display = 'none';
                            nextBtn.style.display = 'none';
                        }
                    }
                }, 10);
            }
        };

        if (carouselView && prevBtn && nextBtn) {
            nextBtn.addEventListener('click', () => {
                const card = carouselView.querySelector('.project-card:not(.hidden)');
                if (card) {
                    const cardWidth = card.offsetWidth;
                    carouselView.scrollBy({ left: cardWidth + 40, behavior: 'smooth' }); // 40px = gap
                }
            });
            prevBtn.addEventListener('click', () => {
                const card = carouselView.querySelector('.project-card:not(.hidden)');
                if (card) {
                    const cardWidth = card.offsetWidth;
                    carouselView.scrollBy({ left: -(cardWidth + 40), behavior: 'smooth' });
                }
            });

            // Vérification initiale et au redimensionnement
            updateCarouselButtons();
            window.addEventListener('resize', updateCarouselButtons);
        }

        // Gestion des filtres projets
        const filterBtns = document.querySelectorAll('.filter-btn');

        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                // Gestion de la classe active
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const filterValue = btn.getAttribute('data-filter');

                projectCards.forEach(card => {
                    if (filterValue === 'all' || card.getAttribute('data-category') === filterValue) {
                        card.classList.remove('hidden');
                        card.style.animation = 'fadeIn 0.5s ease forwards';
                    } else {
                        card.classList.add('hidden');
                    }
                });

                // Mise à jour des boutons après filtrage
                updateCarouselButtons();
            });
        });

        // Application du filtre via URL (si présent)
        const urlParams = new URLSearchParams(window.location.search);
        const filterParam = urlParams.get('filter');
        if (filterParam) {
            const targetBtn = document.querySelector(`.filter-btn[data-filter="${filterParam}"]`);
            if (targetBtn) targetBtn.click();
        }

        // Gestion du Slider Page Projet (Défilement auto des 3 images)
        const galleryTrack = document.querySelector('.gallery-track');
        const projectGallery = document.querySelector('.project-gallery');

        if (galleryTrack && projectGallery) {
            const slides = document.querySelectorAll('.gallery-slide');
            
            // Création dynamique des points de navigation
            const dotsContainer = document.createElement('div');
            dotsContainer.classList.add('gallery-dots');
            projectGallery.appendChild(dotsContainer);

            let currentSlide = 0;
            let slideInterval;

            // Générer les points pour chaque slide
            slides.forEach((_, index) => {
                const dot = document.createElement('div');
                dot.classList.add('gallery-dot');
                if (index === 0) dot.classList.add('active');
                
                // Clic sur un point pour naviguer
                dot.addEventListener('click', () => {
                    goToSlide(index);
                    resetInterval(); // Réinitialise le timer pour éviter un changement brusque après le clic
                });
                
                dotsContainer.appendChild(dot);
            });

            const goToSlide = (index) => {
                currentSlide = index;
                galleryTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
                
                // Mise à jour des points actifs
                document.querySelectorAll('.gallery-dot').forEach((dot, i) => {
                    dot.classList.toggle('active', i === index);
                });
            };
            
            const startInterval = () => {
                slideInterval = setInterval(() => {
                currentSlide = (currentSlide + 1) % slides.length;
                    goToSlide(currentSlide);
                }, 3000);
            };

            const resetInterval = () => {
                clearInterval(slideInterval);
                startInterval();
            };

            // Lancer le défilement automatique
            startInterval();

            // --- Gestion du Drag/Swipe pour le slider projet ---
            let isDragging = false;
            let startX;
            let currentX;
            let initialTranslate;

            const getEventX = (e) => e.touches ? e.touches[0].clientX : e.clientX;

            const onDragStart = (e) => {
                // On ne drague qu'avec le clic gauche
                if (e.type === 'mousedown' && e.button !== 0) return;

                // Empêcher le comportement par défaut (sélection, drag image fantôme) pour la souris
                if (e.type === 'mousedown') e.preventDefault();

                isDragging = true;
                startX = getEventX(e);
                currentX = startX;
                
                // On calcule la position de départ en pixels à partir de la transformation actuelle
                const transformMatrix = new DOMMatrix(window.getComputedStyle(galleryTrack).transform);
                initialTranslate = transformMatrix.m41;

                galleryTrack.style.transition = 'none'; // On enlève la transition pour un drag fluide
                clearInterval(slideInterval); // On arrête le défilement auto
                projectGallery.classList.add('grabbing');
            };

            const onDragMove = (e) => {
                if (!isDragging) return;
                currentX = getEventX(e);
                const diff = currentX - startX;
                galleryTrack.style.transform = `translateX(${initialTranslate + diff}px)`;
            };

            const onDragEnd = () => {
                if (!isDragging) return;
                isDragging = false;
                projectGallery.classList.remove('grabbing');
                galleryTrack.style.transition = 'transform 0.6s ease-in-out'; // On remet la transition

                // On calcule le déplacement final pour décider si on change de slide
                const diff = currentX - startX;
                
                const threshold = slides[0].offsetWidth / 4;

                if (diff < -threshold && currentSlide < slides.length - 1) {
                    currentSlide++;
                } else if (diff > threshold && currentSlide > 0) {
                    currentSlide--;
                }

                goToSlide(currentSlide);
                resetInterval();
            };

            // Ajout des écouteurs d'événements
            projectGallery.addEventListener('mousedown', onDragStart);
            projectGallery.addEventListener('touchstart', onDragStart, { passive: true });

            window.addEventListener('mousemove', onDragMove);
            window.addEventListener('touchmove', onDragMove, { passive: true });

            window.addEventListener('mouseup', onDragEnd);
            window.addEventListener('touchend', onDragEnd);
        }

        // --- Navigation fluide pour le menu déroulant ---
        document.querySelectorAll('.dropdown-content a').forEach(link => {
            link.addEventListener('click', (e) => {
                const href = link.getAttribute('href');
                // On vérifie si le lien contient un filtre et une ancre (ex: ?filter=web#projets)
                if (href && href.includes('?filter=') && href.includes('#')) {
                    const hash = href.substring(href.indexOf('#'));
                    const targetSection = document.querySelector(hash);

                    // Si la section existe sur la page actuelle (on est sur l'accueil)
                    if (targetSection) {
                        e.preventDefault(); // Empêche le rechargement de page

                        // 1. Activer le filtre correspondant
                        const url = new URL(link.href);
                        const filterParam = url.searchParams.get('filter');
                        const filterBtn = document.querySelector(`.filter-btn[data-filter="${filterParam}"]`);
                        if (filterBtn) filterBtn.click();

                        // 2. Scroll doux vers la section
                        targetSection.scrollIntoView({ behavior: 'smooth' });

                        // 3. Mettre à jour l'URL sans recharger la page
                        history.pushState(null, null, href);
                    }
                }
            });
        });

    }, 100); // On attend 100ms pour être sûr que le scroll est bien remonté avant de surveiller
});
