(function () {
    const dataUrl = './assets/data/events.json';
    
    const escapeHtml = value => String(value ?? '').replace(
        /[&<>"']/g,
        char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        }[char])
    );

    const card = (event, compact = false) => {
        const image = escapeHtml(event.images[0]);
        const title = escapeHtml(event.title);
        const date = escapeHtml(event.dateLabel);
        const venue = escapeHtml(event.venue);
        const beneficiaries = event.beneficiaries
            ? ` | ${escapeHtml(event.beneficiaries)} beneficiaries`
            : '';

        if (compact) {
            return `
                <div class="swiper-slide">
                    <a class="event-link" href="event.html?id=${encodeURIComponent(event.id)}">
                        <div class="card">
                            <img src="${image}" alt="${title}" class="card-image" loading="lazy">
                            <div class="card-content">
                                <div class="card-date">&#128197; ${date}</div>
                                <h3 class="card-title">${title}</h3>
                                <p class="card-description">${venue}${beneficiaries}</p>
                            </div>
                        </div>
                    </a>
                </div>`;
        }

        return `
            <div class="swiper-slide">
                <a class="event-link" href="event.html?id=${encodeURIComponent(event.id)}">
                    <div class="event-card">
                        <div class="event-image">
                            <img src="${image}" alt="${title}" loading="lazy">
                        </div>
                        <div class="event-info">
                            <div class="event-date-badge">
                                <div class="day">${date}</div>
                            </div>
                            <h4>${title}</h4>
                            <div class="event-meta">
                                <span>Venue: ${venue}</span>
                            </div>
                            ${event.beneficiaries ? `
                                <div class="event-meta">
                                    <span>Beneficiaries: ${escapeHtml(event.beneficiaries)}</span>
                                </div>` : ''}
                        </div>
                    </div>
                </a>
            </div>`;
    };

    const render = (selector, events, compact) => {
        const wrapper = document.querySelector(`${selector} .swiper-wrapper`);

        if (wrapper) {
            wrapper.innerHTML = events
                .map(event => card(event, compact))
                .join('');
        }
    };

    const setDetail = event => {
        if (!event) {
            document.title = 'Event Not Found - Trichy SRM';
            return;
        }

        document.title = `${event.title} - Trichy SRM Medical College`;

        document.querySelectorAll('[data-event-title]').forEach(title => {
            title.textContent = event.title;
        });

        const date = document.querySelector('[data-event-date]');
        const venue = document.querySelector('[data-event-venue]');
        const description = document.querySelector('[data-event-description]');
        const beneficiaries = document.querySelector('[data-event-beneficiaries]');
        const gallery = document.querySelector('[data-event-gallery]');

        if (date) date.textContent = event.dateLabel;
        if (venue) venue.textContent = event.venue;
        if (description) description.textContent = event.description;

        if (beneficiaries) {
            beneficiaries.textContent = event.beneficiaries
                ? `${event.beneficiaries} beneficiaries`
                : 'Event highlights';
        }

        if (gallery) {
            gallery.innerHTML = event.images.map((image, index) => `
                <figure>
                    <img
                        src="${escapeHtml(image)}"
                        alt="${escapeHtml(event.title)}${event.images.length > 1 ? ` - image ${index + 1}` : ''}"
                    >
                </figure>`).join('');
        }
    };

    const renderDirectory = events => {
        const grid = document.querySelector('#events-grid');
        if (!grid) return;
        const search = document.querySelector('#event-search');
        const year = document.querySelector('#event-year');
        const pagination = document.querySelector('#events-pagination');
        const results = document.querySelector('#events-results');
        const pageSize = 12;
        let page = 1;

        const update = () => {
            const query = search.value.trim().toLowerCase();
            const filtered = events.filter(event =>
                (!year.value || event.date.startsWith(year.value)) &&
                `${event.title} ${event.venue} ${event.description} ${event.dateLabel}`.toLowerCase().includes(query)
            );
            const pages = Math.ceil(filtered.length / pageSize);
            const start = (page - 1) * pageSize;
            grid.innerHTML = filtered.slice(start, start + pageSize).map(event => `
                <a class="directory-event" href="event.html?id=${encodeURIComponent(event.id)}">
                    <img src="${escapeHtml(event.images[0])}" alt="${escapeHtml(event.title)}" loading="lazy">
                    <div class="directory-event-copy">
                        <time datetime="${escapeHtml(event.date)}">${escapeHtml(event.dateLabel)}</time>
                        <h3>${escapeHtml(event.title)}</h3>
                        <p><i class="fas fa-location-dot" aria-hidden="true"></i>${escapeHtml(event.venue)}</p>
                        <span class="directory-event-more">View Event <i class="fas fa-arrow-right" aria-hidden="true"></i></span>
                    </div>
                </a>`).join('') || '<p class="events-empty">No events found. Try another keyword or year.</p>';
            grid.setAttribute('aria-busy', 'false');
            results.textContent = filtered.length
                ? `Showing ${start + 1}–${Math.min(start + pageSize, filtered.length)} of ${filtered.length} events`
                : 'No matching events';
            const visiblePages = [...new Set([1, 2, page - 1, page, page + 1, pages - 1, pages])]
                .filter(number => number >= 1 && number <= pages)
                .sort((a, b) => a - b);
            const pageButtons = visiblePages.map((number, index) => {
                const gap = index > 0 && number - visiblePages[index - 1] > 1
                    ? '<span class="events-pagination-gap" aria-hidden="true">&hellip;</span>' : '';
                return `${gap}<button type="button" data-page="${number}" aria-label="Page ${number}" ${page === number ? 'aria-current="page"' : ''}>${number}</button>`;
            }).join('');
            pagination.innerHTML = pages > 1 ? `
                <button type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Previous page"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
                ${pageButtons}
                <button type="button" data-page="${page + 1}" ${page === pages ? 'disabled' : ''} aria-label="Next page"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>` : '';
        };
        search.addEventListener('input', () => { page = 1; update(); });
        year.addEventListener('change', () => { page = 1; update(); });
        pagination.addEventListener('click', e => {
            const button = e.target.closest('button[data-page]');
            if (!button || button.disabled) return;
            page = Number(button.dataset.page);
            update();
            grid.scrollIntoView({ block: 'start' });
            grid.querySelector('a')?.focus({ preventScroll: true });
        });
        update();
    };

    const eventSelectors = [
        '.events > .events-slider',
        '.news-swiper',
        '.newsletter-swiper'
    ];

    eventSelectors.forEach(selector => {
        const wrapper = document.querySelector(`${selector} .swiper-wrapper`);

        if (wrapper) {
            wrapper.replaceChildren();
        }
    });

    fetch(dataUrl)
        .then(response => {
            if (!response.ok) throw new Error(`Events request failed: ${response.status}`);
            return response.json();
        })
        .then(({ events }) => {
            events.sort((a, b) => b.date.localeCompare(a.date));
            renderDirectory(events);
            render(
                '.events > .events-slider',
                events.filter(event => event.status === 'latest').slice(0, 6),
                false
            );

            render(
                '.news-swiper',
                events
                    .filter(event => event.status === 'upcoming' || event.status === 'latest')
                    .slice(0, 6),
                true
            );

            render(
                '.newsletter-swiper',
                events.filter(event => event.status === 'completed'),
                true
            );

            document.querySelectorAll('.swiper').forEach(element => {
                if (element.swiper) {
                    element.swiper.update();
                }
            });

            const id = new URLSearchParams(location.search).get('id');

            if (id) {
                setDetail(events.find(event => event.id === id));
            }

            document.dispatchEvent(new CustomEvent('events:loaded'));
        })
        .catch(error => {
            console.error('Unable to load events:', error);
            const grid = document.querySelector('#events-grid');
            if (grid) {
                grid.setAttribute('aria-busy', 'false');
                grid.innerHTML = '<p class="events-empty">Unable to load events. Please refresh the page to try again.</p>';
                document.querySelector('#events-results').textContent = 'Events unavailable';
            }
        });
})();
