/**
 * Smart Presenter Knowledge Helper directly driven by `src/data/presentationData.ts`.
 * Produces concise (2–3 natural sentences), classroom-ready spoken summaries and topic answers
 * so Leo can assist live without rambling.
 */

import {
  GROUP_MEMBERS,
  PRESENTATION_META,
  PRESENTATION_SPREADS,
} from '../../data/presentationData';

export interface TopicAnswerResult {
  targetSpread: number;
  targetLabel: string;
  answerScript: string;
}

/**
 * Dedicated warm live-stage introduction script for introducing every group member by name,
 * dynamically synchronized with `GROUP_MEMBERS` in `presentationData.ts`.
 */
export function getGroupIntroductionScript(): string {
  const ordinals = ['pertama', 'kedua', 'ketiga', 'keempat', 'kelima', 'keenam', 'ketujuh'];
  const total = GROUP_MEMBERS.length;
  const membersIntro = GROUP_MEMBERS.map((member, idx) => {
    const ord = ordinals[idx] ?? `ke-${idx + 1}`;
    const prefix = idx === total - 1 && total > 1 ? `dan yang ${ord}` : ord;
    return `${prefix}, ${member.nama}`;
  }).join('; ');

  return `Halo ${PRESENTATION_META.lecturer} dan teman-teman semuanya! Perkenalkan, inilah ${total} anggota dari ${PRESENTATION_META.groupLabel} yang akan membawakan materi ${PRESENTATION_META.title}. ${membersIntro}. Semuanya sudah siap memaparkan materi hari ini, silakan lanjut!`;
}

/**
 * Generates a concise 2–3 sentence summary for the currently active spread (0..8),
 * grounded directly in `presentationData.ts`.
 */
export function getSpreadSummaryScript(spreadIndex: number): string {
  switch (spreadIndex) {
    case 0:
      return `Ini sampul presentasi ${PRESENTATION_META.groupLabel} berjudul ${PRESENTATION_META.title}. Kita akan membahas bagaimana organisasi beradaptasi, alasan penolakan perubahan, dan strategi menjaga kesehatan mental saat bekerja.`;

    case 1: {
      const names = GROUP_MEMBERS.map((m) => m.nama).join(', ');
      return `Halaman ini memperkenalkan lima anggota ${PRESENTATION_META.groupLabel}, yaitu ${names}. Siap membawa pembahasan ${PRESENTATION_META.title} hari ini.`;
    }

    case 2: {
      const bab1 = PRESENTATION_SPREADS.bab1;
      const m1 = bab1.metaphors[0].title;
      const m2 = bab1.metaphors[1].title;
      return `Bab 1 membahas perubahan organisasi sebagai penyesuaian struktur, teknologi, dan cara kerja akibat pemicu eksternal maupun internal. Perubahan ini dipandang lewat dua metafora: ${m1} yang menganggap perubahan sebagai badai sesaat, dan ${m2} yang melihat dunia kerja penuh arus deras tak terduga.`;
    }

    case 3: {
      const lewin = PRESENTATION_SPREADS.lewin;
      return `${lewin.title} memetakan perubahan menjadi tiga fase berurutan. Pertama Unfreezing untuk membongkar pola pikir lama, kedua Changing saat sistem baru dijalankan dengan pendampingan, dan ketiga Refreezing untuk mengunci kebiasaan baru lewat aturan serta apresiasi.`;
    }

    case 4: {
      const bab2 = PRESENTATION_SPREADS.bab2;
      const f1 = bab2.resistanceForms[0].title;
      const f2 = bab2.resistanceForms[1].title;
      return `Bab 2 menjelaskan resistensi perubahan sebagai sikap menolak atau memperlambat transisi karena rasa aman terganggu, baik dari sisi individu maupun budaya organisasi yang kaku. Perlawanan ini muncul dalam dua wujud, yaitu ${f1} seperti protes rapat, serta ${f2} seperti turunnya semangat kerja hingga resign diam-diam.`;
    }

    case 5: {
      const s5 = PRESENTATION_SPREADS.overcomeAndStressIntro;
      const ways = s5.overcomeItems.map((i) => i.title).join(', ');
      return `Halaman ini merangkum tiga cara mengatasi penolakan, yaitu ${ways}. Di sisi kanan, Bab 3 memperkenalkan stres kerja akibat ketidakjelasan tugas dan target yang melonjak saat transisi, yang bila dibiarkan memicu burnout dan tingginya turnover.`;
    }

    case 6: {
      const s6 = PRESENTATION_SPREADS.stressStrategies;
      const ind = s6.individualItems.map((i) => i.title).join(', ');
      const org = s6.organizationalItems.slice(0, 3).map((i) => i.title).join(', ');
      return `Strategi mengelola stres berjalan dari dua arah. Secara individu kita perlu ${ind}; sementara perusahaan berperan melalui ${org}, serta komunikasi yang transparan.`;
    }

    case 7: {
      const c = PRESENTATION_SPREADS.closing;
      const c1 = c.conclusionItems[0].title;
      const c2 = c.conclusionItems[1].title;
      return `Bagian penutup membahas Organisasi Pembelajar yang menjadikan kegagalan sebagai evaluasi dengan pemimpin berempati. Intinya ada dua: ${c1}, dan ${c2}.`;
    }

    case 8:
    default:
      return `Kita sudah berada di halaman penutup presentasi ${PRESENTATION_META.groupLabel}. Terima kasih banyak kepada ${PRESENTATION_META.lecturer} dan teman-teman atas perhatiannya, sekarang sesi tanya jawab dibuka.`;
  }
}

/**
 * Matches presenter or audience topic questions ("Leo apa itu Kurt Lewin?",
 * "Leo apa bedanya stres positif dan negatif?", "Leo apa solusi resistensi?")
 * and returns the exact spread to jump to plus a crisp 2-sentence answer.
 */
export function resolveTopicAnswer(rawQuery: string): TopicAnswerResult | null {
  const q = (rawQuery || '').toLowerCase().trim();
  if (!q) return null;

  // 1. Model Kurt Lewin
  if (/\b(lewin|kurt|unfreezing|unfreeze|changing|refreezing|refreeze|tiga langkah|3 langkah)\b/i.test(q)) {
    return {
      targetSpread: 3,
      targetLabel: 'Model Kurt Lewin',
      answerScript:
        'Model Kurt Lewin membagi perubahan menjadi tiga fase: Unfreezing untuk mencairkan pola pikir lama, Changing untuk menerapkan cara kerja baru, dan Refreezing untuk mengunci kebiasaan baru. Tujuannya agar perubahan benar-benar menempel dan tim tidak balik ke pola lama.',
    };
  }

  // 2. Perbedaan stres positif vs negatif (eustress vs distress)
  if (
    /\b(stres|stress)\b/i.test(q) &&
    /\b(positif|negatif|beda|bedanya|perbedaan|eustress|distress|baik|buruk)\b/i.test(q)
  ) {
    return {
      targetSpread: 5,
      targetLabel: 'Stres Positif vs Negatif',
      answerScript:
        'Stres positif atau eustress adalah tekanan ringan yang masih dalam batas kemampuan sehingga justru memicu fokus dan motivasi berkembang. Sebaliknya, stres negatif atau distress terjadi saat tuntutan kerja melampaui kapasitas hingga memicu kelelahan emosional, burnout, dan turunnya kualitas kerja.',
    };
  }

  // 3. Solusi / cara mengatasi resistensi
  if (
    /\b(solusi|cara|mengatasi|mengelola|atasi|kelola)\b/i.test(q) &&
    /\b(resistensi|penolakan|perlawanan|menolak)\b/i.test(q)
  ) {
    const items = PRESENTATION_SPREADS.overcomeAndStressIntro.overcomeItems;
    return {
      targetSpread: 5,
      targetLabel: 'Solusi Resistensi',
      answerScript: `Ada tiga kunci mengelola resistensi: ${items[0].title}, ${items[1].title}, serta ${items[2].title}. Saat tim paham alasannya dan dilibatkan sejak awal, mereka berubah dari objek aturan menjadi bagian dari solusi.`,
    };
  }

  // 4. Apa itu resistensi / kenapa orang menolak / overt vs implicit
  if (/\b(resistensi|menolak|penolakan|perlawanan|overt|implicit|terselubung)\b/i.test(q)) {
    return {
      targetSpread: 4,
      targetLabel: 'Resistensi Perubahan',
      answerScript:
        'Resistensi perubahan adalah sikap menolak atau memperlambat transisi karena rasa aman dan rutinitas terganggu, baik secara individu maupun budaya organisasi. Wujudnya bisa terbuka seperti protes di rapat, atau terselubung seperti semangat kerja menurun hingga resign diam-diam.',
    };
  }

  // 5. Strategi mengelola stres (individu / perusahaan)
  if (
    /\b(strategi|cara|tips|mengelola|mengatasi|kelola)\b/i.test(q) &&
    /\b(stres|stress|burnout|tekanan|individu|perusahaan|organisasi)\b/i.test(q)
  ) {
    return {
      targetSpread: 6,
      targetLabel: 'Strategi Stres',
      answerScript:
        'Dari sisi individu, kelola stres dengan mengatur prioritas waktu, menjaga fisik dan relaksasi, serta membangun jaringan dukungan. Dari sisi perusahaan, rancang ulang beban kerja yang adil, perjelas peran, sediakan konseling, dan bangun komunikasi transparan.',
    };
  }

  // 6. Apa itu stres kerja / burnout / dampak stres
  if (/\b(stres|stress|burnout|turnover|role ambiguity|tekanan kerja)\b/i.test(q)) {
    return {
      targetSpread: 5,
      targetLabel: 'Stres Kerja (Bab 3)',
      answerScript:
        'Stres kerja adalah tekanan fisik maupun emosional ketika tuntutan pekerjaan melampaui kemampuan, waktu, atau sumber daya seseorang. Di masa transisi, ketidakjelasan peran dan target mendadak dapat memicu burnout serta tingginya angka turnover bila tidak dikelola.',
    };
  }

  // 7. Metafora perubahan (perairan tenang vs arung jeram)
  if (/\b(metafora|perairan tenang|danau|arung jeram|calm waters|white water)\b/i.test(q)) {
    return {
      targetSpread: 2,
      targetLabel: 'Metafora Perubahan',
      answerScript:
        'Metafora Perairan Tenang melihat perubahan seperti badai sesaat di danau stabil yang nanti kembali tenang. Sedangkan Metafora Arung Jeram menggambarkan dunia kerja modern penuh arus deras sehingga organisasi harus lincah beradaptasi terus-menerus.',
    };
  }

  // 8. Apa itu perubahan organisasi / pemicu eksternal & internal
  if (/\b(perubahan organisasi|pemicu|pendorong|eksternal|internal)\b/i.test(q)) {
    return {
      targetSpread: 2,
      targetLabel: 'Perubahan Organisasi (Bab 1)',
      answerScript:
        'Perubahan organisasi adalah penyesuaian terencana maupun bertahap pada struktur, teknologi, kebijakan, dan cara kerja agar tetap relevan. Pemicunya berasal dari luar seperti teknologi AI dan persaingan, serta dari dalam seperti strategi pimpinan dan evaluasi kerja.',
    };
  }

  // 9. Organisasi pembelajar / kesimpulan / inti pembahasan
  if (/\b(pembelajar|learning organization|kesimpulan|inti|pilar)\b/i.test(q)) {
    return {
      targetSpread: 7,
      targetLabel: 'Organisasi Pembelajar',
      answerScript:
        'Organisasi pembelajar adalah organisasi yang terus belajar dari pengalaman dan menjadikan kegagalan sebagai evaluasi dengan kepemimpinan berempati. Kuncinya, perubahan itu pasti dan stres bisa dikelola asalkan aspek psikologis manusianya ikut dijaga.',
    };
  }

  // 10. Siapa anggota kelompok 9
  if (/\b(kelompok|anggota|siapa saja|tim)\b/i.test(q)) {
    const names = GROUP_MEMBERS.map((m) => m.nama).join(', ');
    return {
      targetSpread: 1,
      targetLabel: 'Anggota Kelompok 9',
      answerScript: `Kelompok sembilan beranggotakan lima orang, yaitu ${names}.`,
    };
  }

  return null;
}
