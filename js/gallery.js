// gallery.js —— 诗词配图（含本地上传图片）与 Lightbox
import { state, els } from './state.js?v=20261228c';
import { getImages, deleteImage } from './database.js?v=20261228c';

  export async function renderPoemImages(poemId) {
    if (!els.poemImagesGallery) return [];
    // 每次渲染递增；切换诗词后，较早的异步配图结果不再写入页面。
    const token = ++state.galleryRenderToken;
    els.poemImagesGallery.innerHTML = '';
    const poem = state.allPoems.find(p => p.id === poemId);
    const staticImages = (await Promise.all((poem?.staticImages || []).map(async (path) => {
      const resolved = await window.__YUNFUJI_RESOLVE_ASSET__?.(path);
      return resolved || `./云浮集_YunFuJi/${path}`;
    }))).filter(Boolean);
    const dbImages = await getImages(poemId);
    if (token !== state.galleryRenderToken) return [];
    const allUrls = [...staticImages, ...dbImages.map(img => img.dataUrl)];
    if (allUrls.length === 0) {
      return [];
    }
    staticImages.forEach((url, idx) => {
      const item = document.createElement('div');
      item.className = 'gallery-item';
      const imgEl = document.createElement('img');
      imgEl.src = url;
      imgEl.alt = '配图';
      imgEl.loading = 'lazy';
      imgEl.addEventListener('click', () => openLightbox(allUrls, idx));
      item.appendChild(imgEl);
      els.poemImagesGallery.appendChild(item);
    });
    dbImages.forEach((img, idx) => {
      const globalIdx = staticImages.length + idx;
      const item = document.createElement('div');
      item.className = 'gallery-item';
      const imgEl = document.createElement('img');
      imgEl.src = img.dataUrl;
      imgEl.alt = '配图';
      imgEl.loading = 'lazy';
      imgEl.addEventListener('click', () => openLightbox(allUrls, globalIdx));
      const delBtn = document.createElement('button');
      delBtn.className = 'gallery-delete';
      delBtn.textContent = '×';
      delBtn.title = '删除图片';
      delBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (confirm('确定要删除这张本地配图吗？')) {
          await deleteImage(img.id);
          // 删除期间若已切换到别的诗词，就不再用旧诗刷新图库。
          if (state.allPoems[state.currentPoemIndex]?.id === poemId) {
            renderPoemImages(poemId);
          }
        }
      });
      item.appendChild(imgEl);
      item.appendChild(delBtn);
      els.poemImagesGallery.appendChild(item);
    });
    return allUrls;
  }

  export function openLightbox(images, index) {
    if (!els.lightbox || images.length === 0) return;
    state.lightbox.images = images;
    state.lightbox.currentIndex = index;
    updateLightboxImage();
    els.lightbox.classList.add('active');
  }

  export function closeLightbox() {
    if (els.lightbox) els.lightbox.classList.remove('active');
  }

  export function updateLightboxImage() {
    if (els.lightboxImage && state.lightbox.images.length > 0) {
      els.lightboxImage.src = state.lightbox.images[state.lightbox.currentIndex];
    }
  }
