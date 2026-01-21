// content.js
const tooltip = document.createElement('div');
tooltip.id = 'prelink-tooltip';
tooltip.style.display = 'none';
document.body.appendChild(tooltip);

let currentLink = null;
let tooltipTimeout = null;
let isLoadingMetadata = false;

async function fetchMetadata(url) {
  return new Promise(resolve => {
    chrome.runtime.sendMessage({ action: "fetchMetadata", url }, response => {
      if (response?.html) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(response.html, "text/html");

        let title = doc.querySelector('meta[property="og:title"]')?.content ||
                    doc.querySelector('meta[name="twitter:title"]')?.content ||
                    doc.querySelector('title')?.textContent ||
                    'Sin título';

        let description = doc.querySelector('meta[property="og:description"]')?.content ||
                          doc.querySelector('meta[name="twitter:description"]')?.content ||
                          doc.querySelector('meta[name="description"]')?.content ||
                          'Sin descripción disponible';

        let image = doc.querySelector('meta[property="og:image"]')?.content ||
                    doc.querySelector('meta[name="twitter:image"]')?.content ||
                    doc.querySelector('link[rel="icon"]')?.href ||
                    doc.querySelector('link[rel="shortcut icon"]')?.href ||
                    '';

        if (image && !image.startsWith('http')) {
          const baseUrl = new URL(url);
          image = new URL(image, baseUrl.origin).href;
        }

        resolve({ title, description, image });
      } else {
        resolve(null);
      }
    });
  });
}

function showTooltip(link, event) {
  const url = link.href;

  tooltip.innerHTML = `
    <div class="prelink-loading">
      <div class="prelink-spinner"></div>
      <div class="prelink-url">${url}</div>
    </div>
  `;

  positionTooltip(event);
  tooltip.style.display = 'block';

  if (!isLoadingMetadata) {
    isLoadingMetadata = true;
    fetchMetadata(url).then(metadata => {
      isLoadingMetadata = false;

      if (currentLink === link && metadata) {
        const imageHtml = metadata.image
          ? `<img src="${metadata.image}" alt="Preview" class="prelink-image" onerror="this.style.display='none'">`
          : '<div class="prelink-icon">🔗</div>';

        tooltip.innerHTML = `
          <div class="prelink-content">
            ${imageHtml}
            <div class="prelink-info">
              <div class="prelink-title">${metadata.title}</div>
              <div class="prelink-description">${metadata.description}</div>
              <div class="prelink-url">${url}</div>
            </div>
          </div>
        `;
      }
    });
  }
}

function positionTooltip(event) {
  const tooltipRect = tooltip.getBoundingClientRect();
  const padding = 10;

  let left = event.pageX + padding;
  let top = event.pageY + padding;

  if (left + tooltipRect.width > window.innerWidth + window.scrollX) {
    left = event.pageX - tooltipRect.width - padding;
  }

  if (top + tooltipRect.height > window.innerHeight + window.scrollY) {
    top = event.pageY - tooltipRect.height - padding;
  }

  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
}

function hideTooltip() {
  tooltip.style.display = 'none';
  currentLink = null;
  isLoadingMetadata = false;
}

document.addEventListener('mouseover', (event) => {
  const link = event.target.closest('a');

  if (link && link.href && link.href.startsWith('http')) {
    currentLink = link;

    clearTimeout(tooltipTimeout);
    tooltipTimeout = setTimeout(() => {
      if (currentLink === link) {
        showTooltip(link, event);
      }
    }, 500);
  }
});

document.addEventListener('mouseout', (event) => {
  const link = event.target.closest('a');

  if (link) {
    clearTimeout(tooltipTimeout);
    hideTooltip();
  }
});

document.addEventListener('mousemove', (event) => {
  if (tooltip.style.display === 'block') {
    positionTooltip(event);
  }
});

document.addEventListener('scroll', () => {
  if (tooltip.style.display === 'block') {
    hideTooltip();
  }
});