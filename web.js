
const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
const control = document.getElementById('motionControl');
let paused = false;
function syncPreference() { control.hidden = preference.matches; }
syncPreference();
preference.addEventListener('change', syncPreference);
control.addEventListener('click', () => {
    paused = !paused;
    document.body.classList.toggle('motion-paused', paused);
    control.setAttribute('aria-pressed', String(paused));
    control.setAttribute('aria-label', paused ? 'Resume decorative animations' : 'Pause decorative animations');
    control.textContent = paused ? '▷ Resume motion' : 'Ⅱ Pause motion';
});
if ('IntersectionObserver' in window && !preference.matches) {
    const targets = document.querySelectorAll('.step, .booking>div, .faq>h2, .faq>details');
    targets.forEach((target, index) => {
        target.classList.add('reveal');
        target.style.setProperty('--reveal-delay', (index < 3 ? index * 75 : 0) + 'ms');
    });
    document.body.classList.add('motion-ready');
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
        });
    }, { threshold: 0.08 });
    targets.forEach(target => observer.observe(target));
}

// Invites select the form belonging to the PrototypeB installation.
(() => {
    const provided = new URLSearchParams(location.search).get('form')
        ?? 'https://docs.google.com/forms/d/e/1FAIpQLSfA-UQvuJkVaTuOYdc2dbkIfKFV-M4NhJ0G9rBYmlIiLGnftg/viewform';
    const status = document.getElementById('connectionStatus');
    const frame = document.getElementById('availabilityForm');
    const fallback = document.querySelector('.fallback');
    const direct = document.getElementById('directFormLink');
    try {
        if (!provided) throw Error('Open the website invite from your organizer to load their form.');
        const form = new URL(provided);
        if (form.protocol !== 'https:' || form.hostname !== 'docs.google.com'
            || !/^\/forms\/d\/(?:e\/)?[\w-]+\/viewform$/.test(form.pathname)
            || form.username || form.password || form.port) throw Error('This invite has an invalid form link. Ask your organizer for a new invite.');
        form.searchParams.delete('embedded');
        fallback.querySelector('a').href = form.href;
        direct.href = form.href;
        {
            const custom = new URL('question-form.html',location.href);custom.searchParams.set('v','questions3');custom.searchParams.set('embed','1');custom.searchParams.set('form',form.href);
            const questions = new URLSearchParams(location.search).get('questions');if(questions)custom.searchParams.set('questions',questions);
            frame.src = custom.href;
  frame.addEventListener('load',()=>{try{const main=frame.contentDocument.querySelector('.question-shell');if(main){const resize=()=>frame.style.height=(main.scrollHeight+16)+'px';new ResizeObserver(resize).observe(main);resize();}}catch{}});
            frame.classList.add('custom-primary');
            frame.title = 'CommonTime meeting request';
        }
        frame.hidden = fallback.hidden = direct.hidden = false;
        status.textContent = 'Answer your organizer’s questions below.';
    } catch (error) {
        frame.removeAttribute('src');
        frame.hidden = fallback.hidden = direct.hidden = true;
        status.textContent = error.message;
    }
})();
