/* ============================================
   صوريف الأخبارية - Main JavaScript
   ============================================ */

// ============ Configuration & APIs ============
const UPDATE_INTERVAL = 5 * 60 * 1000; // 5 minutes

let allNews = [];

// ============ Initialization ============
document.addEventListener('DOMContentLoaded', () => {
  initDOM();
  fetchNews();
  
  // Set Auto Update
  setInterval(() => {
    showUpdateIndicator();
    fetchNews(true);
  }, UPDATE_INTERVAL);
});

// ============ DOM Elements Setup ============
function initDOM() {
  // Mobile Menu
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const navLinks = document.getElementById('nav-links');
  
  if (mobileBtn && navLinks) {
    mobileBtn.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });
  }

  // Header Scroll Effect
  const header = document.getElementById('main-header');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // Current Date Setup
  const dateElement = document.getElementById('current-date');
  if (dateElement) {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateElement.textContent = new Date().toLocaleDateString('ar-SA', options);
  }

  // Footer Year
  const yearElement = document.getElementById('footer-year');
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

    // Filter Tabs (not used anymore but kept if user wants it back later)

  // Scroll to Top
  const scrollTopBtn = document.getElementById('scroll-top');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 500) {
      scrollTopBtn.classList.add('visible');
    } else {
      scrollTopBtn.classList.remove('visible');
    }
  });

  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }
}

// ============ Data Fetching ============
async function fetchTelegramChannel() {
  try {
    const url = 'https://t.me/s/ahrarsurif';
    // Using AllOrigins as a free open CORS proxy
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
    
    const response = await fetch(proxyUrl);
    const data = await response.json();
    
    const parser = new DOMParser();
    const doc = parser.parseFromString(data.contents, 'text/html');
    
    const messages = doc.querySelectorAll('.tgme_widget_message');
    const channelNews = [];
    
    messages.forEach(msg => {
      const textEl = msg.querySelector('.tgme_widget_message_text');
      const timeEl = msg.querySelector('.tgme_widget_message_date time');
      
      if (textEl && timeEl) {
        let rawHtml = textEl.innerHTML;
        // preserve line breaks as spaces for title
        let fullText = rawHtml.replace(/<br\s*[\/]?>/gi, " \n ").replace(/<\/?[^>]+(>|$)/g, "");

        let lines = fullText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        let title = lines[0] || 'خبر عاجل من صوريف';
        if (title.length > 70) title = title.substring(0, 70) + '...';
        
        let imgUrl = null;
        let vidUrl = null;
        const imgEl = msg.querySelector('.tgme_widget_message_photo_wrap');
        const vidEl = msg.querySelector('.tgme_widget_message_video');
        
        if (vidEl) {
          vidUrl = vidEl.getAttribute('src');
        }

        if (imgEl) {
          const bgImg = imgEl.style.backgroundImage;
          if (bgImg) imgUrl = bgImg.slice(4, -1).replace(/["']/g, '');
        }
        if (!imgUrl && !vidUrl) {
          const vidThumbEl = msg.querySelector('.tgme_widget_message_video_thumb');
          if (vidThumbEl) {
            const bgImg = vidThumbEl.style.backgroundImage;
            if (bgImg) imgUrl = bgImg.slice(4, -1).replace(/["']/g, '');
          }
        }
        
        const pubDate = timeEl.getAttribute('datetime');
        const linkEl = msg.querySelector('.tgme_widget_message_date');
        const link = linkEl ? linkEl.getAttribute('href') : url;
        
        channelNews.push({
          title: title,
          description: fullText,
          link: link,
          pubDate: pubDate,
          thumbnail: imgUrl,
          video: vidUrl,
          sourceName: 'قناة صوريف',
        });
      }
    });
    
    return channelNews;
  } catch (error) {
    console.error('Error fetching telegram channel:', error);
    return [];
  }
}

async function fetchNews(isUpdate = false) {
  try {
    const telegramNews = await fetchTelegramChannel();
    allNews = telegramNews.sort((a, b) => new Date(b.pubDate) - new Date(a.pubDate));
    
    // Update UI Components
    if (allNews.length > 0) {
      updateTicker();
      updateHeroSection();
      renderNewsGrid();
      updateTrending();
      updateLastSyncTime();
    }
    
    if (isUpdate) {
      hideUpdateIndicator();
    }

  } catch (error) {
    console.error('Error in general fetch process:', error);
  }
}

// ============ UI Updaters ============

function updateTicker() {
  const tickerContainer = document.getElementById('breaking-ticker');
  if (!tickerContainer) return;
  
  const tickerItems = allNews.slice(0, 10).map(news => `<span>${news.title} - ${news.sourceName}</span>`).join('');
  tickerContainer.innerHTML = tickerItems;
}

function updateHeroSection() {
  if (allNews.length < 4) return;
  
  // Main Hero
  const mainNews = allNews[0];
  const heroTitle = document.getElementById('hero-title');
  const heroDesc = document.getElementById('hero-desc');
  const heroTime = document.getElementById('hero-time');
  const heroSource = document.getElementById('hero-source');
  const heroImage = document.querySelector('#hero-main .card-image');
  
  if (heroTitle) heroTitle.textContent = mainNews.title;
  
  // Generate description without any html tags safely
  if (heroDesc) {
      heroDesc.textContent = stripHtml(mainNews.description).substring(0, 120) + '...';
  }
  
  if (heroTime) heroTime.textContent = timeAgo(mainNews.pubDate);
  if (heroSource) heroSource.textContent = mainNews.sourceName;
  
  
  if (heroImage) {
    if (mainNews.video) {
        heroImage.style.display = 'flex';
        heroImage.innerHTML = `<video src="${mainNews.video}" autoplay muted loop playsinline style="width:100%; height:100%; object-fit:cover;"></video>`;
    } else if (mainNews.thumbnail) {
        heroImage.style.display = 'flex';
        const safeTitle = mainNews.title.replace(/"/g, '&quot;');
        heroImage.innerHTML = `<img src="${mainNews.thumbnail}" alt="${safeTitle}" style="width:100%; height:100%; object-fit:cover;">`;
    } else {
        heroImage.style.display = 'none';
    }
  }
  
  document.getElementById('hero-main').onclick = () => window.open(mainNews.link, '_blank');

  // Side Hero Cards
  const heroSide = document.getElementById('hero-side');
  if (heroSide) {
    heroSide.innerHTML = '';
    const sideNews = allNews.slice(1, 4);
    
    const categories = [
      { icon: 'fas fa-fire', text: 'عاجل' },
      { icon: 'fas fa-bolt', text: 'أهم الأخبار' },
      { icon: 'far fa-newspaper', text: 'تغطية' }
    ];

    sideNews.forEach((news, index) => {
      const card = document.createElement('div');
      card.className = 'hero-side-card';
      card.onclick = () => window.open(news.link, '_blank');
      card.innerHTML = `
        <div class="card-category"><i class="${categories[index].icon}"></i> ${categories[index].text}</div>
        <h3>${news.title}</h3>
        <p>${stripHtml(news.description).substring(0, 60)}...</p>
        <div class="card-meta">
          <span><i class="far fa-clock"></i> ${timeAgo(news.pubDate)} • ${news.sourceName}</span>
        </div>
      `;
      heroSide.appendChild(card);
    });
  }
}

function renderNewsGrid() {
  const gridContainer = document.getElementById('news-grid');
  if (!gridContainer) return;
  
  gridContainer.innerHTML = '';
  
  let filteredNews = allNews;
    
  // Start after the 4 items used in Hero
  filteredNews = filteredNews.slice(4, 16);
  
  if (filteredNews.length === 0) {
    gridContainer.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <i class="far fa-frown"></i>
        <p>عذراً، لا توجد أخبار حالياً.</p>
      </div>`;
    return;
  }

  filteredNews.forEach((news, index) => {
    const safeTitle = news.title.replace(/"/g, '&quot;');
    
    let mediaHtml = '';
    if (news.video) {
        mediaHtml = `<div class="news-card-image">
                       <video src="${news.video}" autoplay muted loop playsinline style="width:100%; height:100%; object-fit:cover;"></video>
                       <span class="source-badge">${news.sourceName}</span>
                     </div>`;
    } else if (news.thumbnail) {
        mediaHtml = `<div class="news-card-image">
                       <img src="${news.thumbnail}" alt="${safeTitle}" style="width:100%; height:100%; object-fit:cover;">
                       <span class="source-badge">${news.sourceName}</span>
                     </div>`;
    }
    
    const card = document.createElement('div');
    card.className = 'news-card';
    card.style.animationDelay = `${index * 0.1}s`;
    card.onclick = () => window.open(news.link, '_blank');
    
    card.innerHTML = `
      ${mediaHtml}
      <div class="news-card-body">
        <h3>${news.title}</h3>
        <div class="card-meta">
          <span><i class="far fa-clock"></i> ${timeAgo(news.pubDate)}</span>
        </div>
      </div>
    `;
    
    gridContainer.appendChild(card);
  });
}

function updateTrending() {
  const trendingContainer = document.getElementById('trending-list');
  if (!trendingContainer) return;
  
  trendingContainer.innerHTML = '';
  // Randomly pick top trending for visual sake from the set of news
  const trendingNews = [...allNews].sort(() => 0.5 - Math.random()).slice(0, 5);
  
  trendingNews.forEach((news, index) => {
    const item = document.createElement('div');
    item.className = 'trending-item';
    item.onclick = () => window.open(news.link, '_blank');
    
    item.innerHTML = `
      <div class="trending-number">${index + 1}</div>
      <div class="trending-content">
        <h4>${news.title}</h4>
        <span>${timeAgo(news.pubDate)} • ${news.sourceName}</span>
      </div>
    `;
    trendingContainer.appendChild(item);
  });
}

function updateLastSyncTime() {
  const syncTimeSpan = document.getElementById('last-update-time');
  if (syncTimeSpan) {
    const options = { hour: '2-digit', minute: '2-digit', second: '2-digit' };
    syncTimeSpan.innerHTML = `<i class="fas fa-sync-alt"></i> آخر تحديث: ${new Date().toLocaleTimeString('ar-SA', options)}`;
  }
}

function showUpdateIndicator() {
  const indicator = document.getElementById('update-indicator');
  if (indicator) {
    indicator.classList.add('updating');
    indicator.querySelector('span').textContent = 'جاري التحديث...';
  }
}

function hideUpdateIndicator() {
  const indicator = document.getElementById('update-indicator');
  if (indicator) {
    setTimeout(() => {
      indicator.classList.remove('updating');
      indicator.querySelector('span').textContent = 'مباشر - تحديث تلقائي';
    }, 1000);
  }
}

// ============ Utility functions ============
function stripHtml(html) {
  if (!html) return '';
  const tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
}

function timeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);
  
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + ' سنة';
  
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + ' شهر';
  
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + ' يوم';
  
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + ' ساعة';
  
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + ' دقيقة';
  
  return 'الآن';
}
