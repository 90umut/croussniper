const axios = require('axios');
const cheerio = require('cheerio');

// === CONFIGURATION ===
const TELEGRAM_TOKEN = "8306570143:AAEunl7zCT_o3oZHpnjgjgXLO14cvyscnb0";
const TELEGRAM_CHAT_ID = "-1002835392348";

const url = "https://trouverunlogement.lescrous.fr/tools/41/search"

function extractPostalCodeAndCity(address) {
    const match = address.match(/(\d{5})\s+(.+)/);
    return match ? `${match[1]} ${match[2].trim()}` : '';
  }

  
async function getHousings(){
      try {
        const headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7",
            "Accept-Encoding": "gzip, deflate, br",
            "Connection": "keep-alive",
            "Upgrade-Insecure-Requests": "1",
            "Referer": "https://www.google.com/",
            "Cache-Control": "max-age=0"
          };
          
        const response = await axios.get(url, { headers });
        
        let housings = []

        const $ = cheerio.load(response.data);
    
        const cards = $('.fr-card')

        cards.each((i,elem) => {
            const card = $(elem)

            const price = card.find('.fr-badge').first().text().trim();
            const imageUrl = card.find('.fr-responsive-img').attr('src') || '';
            const residenceName = card.find('.fr-card__title a').text().trim();
            const address = extractPostalCodeAndCity(card.find('.fr-card__desc').first().text().trim());
        
            const infoList = card.find('.fr-card__end').children();
    
            const surface = $(infoList[0]).text().trim();
            const type = $(infoList[1]).text().trim();;
            const bed = $(infoList[2]).text().trim();;
            const amenities = $(infoList[3]).text().trim();;

            housings.push({
                price,
                imageUrl,
                residenceName,
                address,
                surface,
                type,
                bed,
                amenities
            })

        })

        return housings
      } catch (error) {
        console.error("Erreur lors du chargement de la page :", error.message);
        return null;
      }
}

function generateTelegramMessage({ 
    price, 
    imageUrl, 
    residenceName, 
    address, 
    surface, 
    type, 
    bed, 
    amenities 
  }) {
    // Extraction du code postal et de la ville
    const match = address.match(/(\d{5})\s+(.+)/);
    const postalCode = match ? match[1] : '';
    const city = match ? match[2] : '';
  
    const message = `
  🏠 *${residenceName}*
  📍 *${postalCode} ${city}*
  💶 *${price}*
  📏 ${surface}
  👤 ${type}
  🛏️ ${bed}
  🛁 ${amenities}
    `.trim();
  
    return {
      photo: imageUrl,
      caption: message,
      parse_mode: 'Markdown'
    };
  }

  

async function sendTelegramMessage(housing){
    const msg = generateTelegramMessage(housing)

console.log(msg.photo)
    const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendPhoto`;
    const data = {
        chat_id: TELEGRAM_CHAT_ID,
        caption: msg.caption,
        photo : msg.photo, 
        parse_mode: 'Markdown'
    };
    
    try {
        const res = await axios.post(url, data);
        return res.status === 200;
    } catch (err) {
        console.error('Erreur Telegram :', err.code);
        return false;
    }

}

  const fs = require('fs');

   function loadPreviousHousings() {
      const data = fs.readFileSync('logements.json',"utf-8")


      return JSON.parse(data);
  }
  
   function saveHousings(housings) {
      // fs.writeFile("/logements.json", JSON.stringify(housings, null, 2));
      fs.writeFileSync("logements.json", JSON.stringify(housings, null, 2));
  }
  
  function getNewHousings(currentHousings, previousHousings) {
    const previousAddresses = new Set(Object.keys(previousHousings));
  
    const newHousings = currentHousings.filter(housing => {
      return !previousAddresses.has(housing.address);
    });
  
    return newHousings;
  }
  

  
  async function main() {
      const previousHousings = loadPreviousHousings();
      
      const currentHousings = await getHousings();
      if (!currentHousings) return;
  
      const newHousings = getNewHousings(currentHousings,previousHousings)
      if (!newHousings) return;

      for (const housing of newHousings) {
          await sendTelegramMessage(housing); // <-- ta fonction déjà existante
      }
      /*
      const allHousings = listToObject(currentHousings);
      saveHousings(allHousings);*/
      const allHousings = listToObject(currentHousings);

      const objectToSave = {
        ...allHousings,
        info: {
          count: currentHousings.length
        }
      };

      saveHousings(objectToSave);
  }
  
  function listToObject(list, key = 'address') {
    return Object.fromEntries(
      list.map(item => [item[key], item])
    );
  }
  
  async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
  
  async function loop() {
    while (true) {
      try {
        await main();         // attends que main se termine
      } catch (err) {
        console.error('Erreur dans main:', err);
      }
      await sleep(10000);      // attends 5 secondes avant la prochaine exécution
    }
  }
 //loop()




     async function test(){
 const urll = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendPhoto`;
 const data = {
     chat_id: TELEGRAM_CHAT_ID,
     caption: "Test",
     photo : "https://upload.wikimedia.org/wikipedia/commons/9/9a/The_jungle_book_%281894%29_%2814782626374%29.jpg", 
     parse_mode: 'Markdown'
 };
 
 try {
     const res = await axios.post(urll, data);
     console.log( res.status );
 } catch (err) {
     console.error('Erreur Telegram :', err.code);
    
 } 
     } 

  loop()