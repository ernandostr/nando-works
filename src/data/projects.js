import dr1 from '../assets/kahf decode/the key process/3. The Key Process - Designing Interface & Doing Design Review/1.avif';
import dr2 from '../assets/kahf decode/the key process/3. The Key Process - Designing Interface & Doing Design Review/2.avif';
import dr3 from '../assets/kahf decode/the key process/3. The Key Process - Designing Interface & Doing Design Review/3.avif';
import dr4 from '../assets/kahf decode/the key process/3. The Key Process - Designing Interface & Doing Design Review/4.avif';
import dr5 from '../assets/kahf decode/the key process/3. The Key Process - Designing Interface & Doing Design Review/5.avif';
import dr6 from '../assets/kahf decode/the key process/3. The Key Process - Designing Interface & Doing Design Review/6.avif';
import mitraCover from '../assets/mitra bukalapak/cover-detail-article.jpg';
import mitraInterfaceSingle from '../assets/mitra bukalapak/interface - single.jpg';
import mitraInterfaceAll from '../assets/mitra bukalapak/interface - all compiles.jpg';
import kakVideo from '../assets/asistensi kak/asistensi-kak.mp4';
import kakPoster from '../assets/asistensi kak/asistensi-kak-poster.jpg';

export const projects = [
  {
    id: 3,
    index: '01',
    title: 'GovTech Procurement - From 7 Days to Minutes',
    category: 'Product Design',
    year: '2026',
    tldr: 'An AI assistant inside SiRUP that turns a planned package into a first-draft ToR in minutes, with the PPK still in control.',
    images: [],
    video: kakVideo,
    poster: kakPoster,
    comingSoon: true,
  },
  {
    id: 1,
    index: '02',
    title: 'Defining Key Visual and Designing Interface For Kahf Decode',
    category: 'Product Design',
    year: '2025',
    tldr: "Kahf's initial designs for their AI-powered mall kiosk, covering skin analysis, hairstyle detection, and outfit recommendations, felt disconnected from the brand's premium identity. In 3 weeks, I rebuilt the visual direction and interface from scratch, unifying flows across three AI features while navigating four stakeholders with competing visions.",
    images: [dr3, dr2, dr1, dr4, dr6],
    slug: 'kahf-decode',
  },
  {
    id: 2,
    index: '03',
    title: 'Mitra Bukalapak - Enabler elder seller to sell voucher game to their own customers.',
    category: 'UI/UX',
    year: '2023',
    tldr: 'Designing a feature for Mitra Bukalapak agents to offer digital game vouchers to their own customers, expanding their revenue streams through a simple and accessible interface.',
    images: [mitraCover, mitraInterfaceSingle, mitraInterfaceAll],
    slug: 'mitra-bukalapak',
  },
];
