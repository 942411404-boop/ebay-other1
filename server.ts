import express from 'express';
import cors from 'cors';
import axios from 'axios';
import * as cheerio from 'cheerio';
import puppeteer from 'puppeteer';
import { createServer as createViteServer } from 'vite';
import path from 'path';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const DOMAINS: Record<string, string> = {
  US: 'https://www.ebay.com',
  UK: 'https://www.ebay.co.uk',
  DE: 'https://www.ebay.de',
  AU: 'https://www.ebay.com.au',
  IT: 'https://www.ebay.it',
};

app.get('/api/search', async (req, res) => {
  const { keyword, country } = req.query;

  if (!keyword || typeof keyword !== 'string') {
    return res.status(400).json({ error: 'Keyword is required' });
  }

  const countryCode = (country as string) || 'US';
  const domain = DOMAINS[countryCode] || DOMAINS['US'];
  const searchUrl = `${domain}/sch/i.html?_nkw=${encodeURIComponent(keyword)}&_t=${Date.now()}`;

  try {
    const proxiedUrl = `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(searchUrl)}`;
    const response = await axios.get(proxiedUrl);
    const html = response.data;
    
    const $ = cheerio.load(html);

    const items: any[] = [];
    
    // Total results
    const totalResultsText = $('.srp-controls__count-heading').text().trim();
    let totalResults = 0;
    const match = totalResultsText.replace(/,/g, '').match(/(\d+)/);
    if (match) {
      totalResults = parseInt(match[1], 10);
    }

    // Parse items
    const itemElements = $('.srp-results .s-item').length > 0 ? $('.srp-results .s-item') : $('.srp-results .s-card');
    
    itemElements.each((index, element) => {
      // Skip the first item if it's a "Shop on eBay" placeholder
      if ($(element).hasClass('s-item__pl-on-bottom')) return;
      if (items.length >= 10) return false; // Only top 10

      const title = $(element).find('.s-item__title, .s-card__title').text().trim();
      if (!title || title.includes('Shop on eBay')) return;

      const price = $(element).find('.s-item__price, .s-card__price').text().trim();
      
      // Store name
      let storeName = $(element).find('.s-item__seller-info-text').text().trim();
      if (!storeName) {
        // Try to extract from text like "rennwerkzeuge 99,1% positiv (2.078)"
        const text = $(element).text();
        const sellerMatch = text.match(/(?:Verk\u00e4ufer|Seller)?([a-zA-Z0-9_-]+)\s+\d+[.,]\d+%\s+positiv/i) || text.match(/([a-zA-Z0-9_-]+)\s+\d+[.,]\d+%\s+positive/i);
        if (sellerMatch) {
          storeName = sellerMatch[1].replace(/^Verk\u00e4ufer|^Seller/i, '');
        } else {
          storeName = 'Unknown Store';
        }
      }
      
      // Sales volume
      let sales = $(element).find('.s-item__quantitySold').text().trim();
      if (!sales) {
        // Sometimes it's in a different element
        const subtitle = $(element).find('.s-item__subtitle, .s-card__subtitle, .s-card__attribute-row').text().trim();
        const salesMatch = $(element).text().match(/(\d+(?:\.\d+)?)\+?\s*(sold|verkauft)/i);
        if (salesMatch) {
          sales = `${salesMatch[1]} sold`;
        } else {
          sales = 'N/A';
        }
      }

      // Sponsored
      const sponsoredText = $(element).find('.s-item__sponsored').text().trim();
      const isSponsored = sponsoredText.length > 0 || $(element).find('.s-item__title--has-tags').text().toLowerCase().includes('sponsored') || $(element).text().toLowerCase().includes('anzeige') || $(element).text().toLowerCase().includes('sponsored');

      const imageUrl = $(element).find('.s-item__image-img, .s-card__image').attr('src') || '';
      const itemUrl = $(element).find('.s-item__link, .s-card__link').attr('href') || '';
      
      const location = $(element).find('.s-item__location, .s-item__itemLocation').text().trim();
      console.log('Location for', title, ':', location);

      items.push({
        id: index,
        title,
        price,
        storeName,
        sales,
        isSponsored,
        imageUrl,
        itemUrl,
        location
      });
    });

    if (items.length === 0) {
      console.log('No items found. HTML length:', html.length);
      return res.json({ totalResults: 0, items: [], html: html.substring(0, 5000) });
    }

    res.json({
      totalResults,
      items
    });

  } catch (error: any) {
    console.error('Error fetching eBay data:', error);
    res.status(500).json({ error: 'Failed to fetch data from eBay', details: error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
