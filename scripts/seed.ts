/**
 * Seed ChromaDB with representative gastric + general-medical guideline content.
 * Run with: npx tsx scripts/seed.ts
 */
import { embedTexts } from '../src/lib/gemini';
import { addDocuments, getCollectionCount } from '../src/lib/chroma';
import type { DocumentChunk } from '../src/types';
import { resolveGuidelineMetadata, toChunkMetadata } from '../src/lib/document-metadata';

interface SeedEntry {
  content: string;
  source: string;
  organization: string;
  section: string;
  page: number;
  evidenceGrade?: string;
  evidenceLevel?: string;
  publicationDate?: string;
}

function inferSpecialty(source: string): 'gastric' | 'general' {
  const lower = source.toLowerCase();
  if (lower.includes('nice') || lower.includes('htg') || lower.includes('ng')) return 'general';
  return 'gastric';
}

function inferGuidelineType(source: string): string {
  const lower = source.toLowerCase();
  if (lower.includes('htg')) return 'health-technology-guidance';
  if (lower.includes('ajcc')) return 'staging-manual';
  if (lower.includes('who')) return 'reference-classification';
  return 'clinical-guideline';
}

const SEED_DATA: SeedEntry[] = [
  // ── NCCN Guidelines ──
  {
    content:
      'For patients with resectable gastric cancer (stages I-III), the preferred approach is perioperative chemotherapy with FLOT (fluorouracil, leucovorin, oxaliplatin, and docetaxel) regimen, consisting of 4 preoperative and 4 postoperative cycles. This is category 1 evidence based on the FLOT4-AIO trial, which demonstrated superior overall survival compared to ECF/ECX.',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'Perioperative Chemotherapy',
    page: 12,
    evidenceGrade: 'Category 1',
  },
  {
    content:
      'Surgical resection remains the only curative treatment for gastric cancer. For distal tumors, subtotal gastrectomy is preferred when a 4-cm proximal margin can be achieved. For proximal tumors or when adequate margins cannot be achieved with subtotal gastrectomy, total gastrectomy is recommended. D2 lymph node dissection is preferred over D1 dissection (category 2A).',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'Surgical Management',
    page: 15,
    evidenceGrade: 'Category 2A',
  },
  {
    content:
      'HER2 testing is recommended for all patients with metastatic or locally advanced gastric or gastroesophageal junction (GEJ) adenocarcinoma. Testing should be performed using immunohistochemistry (IHC) first, followed by fluorescence in situ hybridization (FISH) for IHC 2+ cases. HER2-positive patients (IHC 3+ or IHC 2+/FISH+) should receive trastuzumab in combination with chemotherapy as first-line treatment.',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'Biomarker Testing',
    page: 8,
    evidenceGrade: 'Category 1',
  },
  {
    content:
      'First-line treatment for HER2-negative metastatic gastric cancer includes fluoropyrimidine (5-FU or capecitabine) plus oxaliplatin or cisplatin. The addition of nivolumab to chemotherapy is recommended for PD-L1 CPS ≥ 5 tumors based on the CheckMate 649 trial. For MSI-H/dMMR tumors, pembrolizumab monotherapy or nivolumab plus ipilimumab can be considered.',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'Systemic Therapy — Metastatic',
    page: 22,
    evidenceGrade: 'Category 1',
  },
  {
    content:
      'Staging of gastric cancer uses the AJCC 8th edition TNM system. T1a: tumor invades lamina propria or muscularis mucosae. T1b: tumor invades submucosa. T2: tumor invades muscularis propria. T3: tumor penetrates subserosal connective tissue without invasion of visceral peritoneum. T4a: tumor invades serosa (visceral peritoneum). T4b: tumor invades adjacent structures.',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'TNM Staging',
    page: 5,
    evidenceGrade: 'Category 2A',
  },
  {
    content:
      'Endoscopic resection (endoscopic mucosal resection or endoscopic submucosal dissection) may be considered for early gastric cancer (T1a) meeting the following criteria: well or moderately differentiated adenocarcinoma, ≤ 2 cm in size, no ulceration, and no lymphovascular invasion. Endoscopic submucosal dissection (ESD) has expanded indications compared to EMR, allowing for en bloc resection of larger lesions.',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'Endoscopic Resection',
    page: 10,
    evidenceGrade: 'Category 2B',
  },
  {
    content:
      'Surveillance after curative-intent treatment includes: history and physical examination every 3-6 months for 1-2 years, then every 6-12 months for 3-5 years. CBC, comprehensive metabolic panel, and imaging (CT chest/abdomen/pelvis) as clinically indicated. EGD for subtotal gastrectomy patients. Nutritional counseling and B12 supplementation for total gastrectomy patients.',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'Surveillance',
    page: 30,
    evidenceGrade: 'Category 2A',
  },
  {
    content:
      'Palliative care should be integrated early in the management of advanced gastric cancer. For patients with gastric outlet obstruction, endoscopic stenting or surgical bypass (gastrojejunostomy) should be considered. For malignant ascites, paracentesis and consideration of intraperitoneal chemotherapy may provide symptom relief. Best supportive care includes nutritional support, pain management, and psychosocial support.',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'Palliative Care',
    page: 35,
    evidenceGrade: 'Category 2A',
  },

  // ── ESMO Guidelines ──
  {
    content:
      'ESMO recommends perioperative chemotherapy with the FLOT regimen for resectable gastric cancer (cT2+ or cN+). The FLOT4-AIO trial demonstrated a significant improvement in overall survival (50 months vs 35 months) and pathological complete response rate (16% vs 6%) compared to ECF/ECX. Three preoperative and three postoperative cycles are recommended for a total treatment period of approximately 18 weeks.',
    source: 'ESMO Gastric Cancer Guidelines',
    organization: 'ESMO',
    section: 'Perioperative Treatment',
    page: 8,
    evidenceGrade: 'I, A',
  },
  {
    content:
      'For the surgical treatment of gastric cancer, ESMO recommends D2 lymphadenectomy as the standard surgical approach for curative resection. A minimum of 16 lymph nodes should be examined for adequate staging. Spleen-preserving D2 dissection is recommended unless the spleen is directly involved. Laparoscopic gastrectomy can be considered in experienced centers for early-stage disease.',
    source: 'ESMO Gastric Cancer Guidelines',
    organization: 'ESMO',
    section: 'Surgery',
    page: 10,
    evidenceGrade: 'I, A',
  },
  {
    content:
      'ESMO recommends comprehensive molecular profiling for advanced gastric cancer including: HER2 status (IHC/FISH), PD-L1 combined positive score (CPS), microsatellite instability (MSI) or mismatch repair (MMR) status, Epstein-Barr virus (EBV) status, and FGFR2 amplification. Claudin 18.2 expression testing is emerging as a relevant biomarker following positive results from the SPOTLIGHT and GLOW trials with zolbetuximab.',
    source: 'ESMO Gastric Cancer Guidelines',
    organization: 'ESMO',
    section: 'Molecular Profiling',
    page: 14,
    evidenceGrade: 'I, A',
  },
  {
    content:
      'For first-line treatment of HER2-negative advanced gastric cancer, ESMO recommends a platinum-fluoropyrimidine doublet. The addition of nivolumab is recommended for PD-L1 CPS ≥ 5 based on CheckMate 649. For MSI-H tumors, pembrolizumab monotherapy is an option. Second-line options include ramucirumab plus paclitaxel, irinotecan, or trifluridine/tipiracil for later lines.',
    source: 'ESMO Gastric Cancer Guidelines',
    organization: 'ESMO',
    section: 'Advanced Disease Treatment',
    page: 18,
    evidenceGrade: 'I, A',
  },
  {
    content:
      'ESMO notes that the Lauren classification divides gastric adenocarcinoma into intestinal, diffuse, and mixed types. The intestinal type is more common in elderly patients and endemic areas, often preceded by Helicobacter pylori-driven metaplastic cascade. Diffuse type tends to affect younger patients, is often associated with CDH1 germline mutations (hereditary diffuse gastric cancer), and carries a worse prognosis.',
    source: 'ESMO Gastric Cancer Guidelines',
    organization: 'ESMO',
    section: 'Pathology',
    page: 3,
    evidenceGrade: 'V, A',
  },

  // ── Japanese Guidelines ──
  {
    content:
      'The Japanese Gastric Cancer Treatment Guidelines recommend D2 gastrectomy as the standard operation for clinical stage II-III gastric cancer. D1+ dissection is recommended for cT1N0 tumors. For clinical T1a tumors meeting absolute indication criteria (differentiated, ≤2 cm, UL−, cT1a), endoscopic submucosal dissection (ESD) is the preferred treatment. Expanded ESD indications include undifferentiated ≤2 cm, UL− tumors.',
    source: 'Japanese Gastric Cancer Treatment Guidelines',
    organization: 'JGCA',
    section: 'Surgical Treatment',
    page: 15,
    evidenceGrade: 'A',
  },
  {
    content:
      'Japanese guidelines classify lymph node stations around the stomach into groups. D1 includes perigastric nodes (stations 1-7). D2 adds stations 8a, 9, 11p, 11d, and 12a. Extended (D2+) dissection may include station 13 (retropancreatic) and station 14v (along the superior mesenteric vein). The number of metastatic lymph nodes is the most important prognostic factor after curative resection.',
    source: 'Japanese Gastric Cancer Treatment Guidelines',
    organization: 'JGCA',
    section: 'Lymph Node Dissection',
    page: 20,
    evidenceGrade: 'B',
  },
  {
    content:
      'For stage II gastric cancer after D2 gastrectomy, S-1 (tegafur/gimeracil/oteracil) adjuvant monotherapy for 1 year is the standard of care in Japan (ACTS-GC trial). For stage III disease, the combination of S-1 plus docetaxel is recommended based on the JACCRO GC-07 trial, which demonstrated improved 3-year relapse-free survival (65.9% vs 49.6%) compared to S-1 alone.',
    source: 'Japanese Gastric Cancer Treatment Guidelines',
    organization: 'JGCA',
    section: 'Adjuvant Chemotherapy',
    page: 28,
    evidenceGrade: 'A',
  },
  {
    content:
      'Japanese guidelines emphasize the importance of Helicobacter pylori eradication for the prevention of gastric cancer. Eradication reduces the risk of metachronous gastric cancer after endoscopic resection. Annual endoscopic surveillance is recommended even after successful eradication. Pepsinogen testing (pepsinogen I/II ratio) combined with H. pylori serology (ABC classification) is used for risk stratification in screening programs.',
    source: 'Japanese Gastric Cancer Treatment Guidelines',
    organization: 'JGCA',
    section: 'Prevention and Screening',
    page: 5,
    evidenceGrade: 'B',
  },

  // ── WHO/IARC ──
  {
    content:
      'Gastric cancer is the fifth most common cancer worldwide and the fourth leading cause of cancer-related death. Approximately 1.09 million new cases and 769,000 deaths occurred in 2020 (GLOBOCAN). The highest incidence rates are observed in East Asia (particularly Japan and South Korea), followed by Eastern Europe and South America. Helicobacter pylori infection is classified as a Group 1 carcinogen and is the strongest identified risk factor for non-cardia gastric cancer.',
    source: 'WHO Classification of Tumours: Digestive System',
    organization: 'WHO',
    section: 'Epidemiology',
    page: 62,
    evidenceGrade: 'N/A',
  },
  {
    content:
      'Risk factors for gastric cancer include: Helicobacter pylori infection (6-fold increased risk), high-salt diet, smoked and processed food consumption, tobacco smoking, obesity (particularly for cardia cancers), previous gastric surgery, pernicious anemia, and family history. Protective factors include consumption of fresh fruits and vegetables, vitamin C intake, and regular aspirin use.',
    source: 'WHO Classification of Tumours: Digestive System',
    organization: 'WHO',
    section: 'Risk Factors',
    page: 64,
  },

  // ── AJCC/TNM ──
  {
    content:
      'AJCC 8th edition gastric cancer staging: Stage IA: T1N0M0. Stage IB: T1N1M0 or T2N0M0. Stage IIA: T1N2M0 or T2N1M0 or T3N0M0. Stage IIB: T1N3aM0 or T2N2M0 or T3N1M0 or T4aN0M0. Stage IIIA: T2N3aM0, T3N2M0, T4aN1-2M0, or T4bN0M0. Stage IIIB: T1-2N3bM0, T3N3aM0, T4aN3aM0, or T4bN1-2M0. Stage IIIC: T3N3bM0, T4aN3bM0, T4bN3a-3bM0. Stage IV: any T, any N, M1.',
    source: 'AJCC Cancer Staging Manual, 8th Edition',
    organization: 'AJCC',
    section: 'Stage Grouping',
    page: 210,
    evidenceGrade: 'N/A',
  },
  {
    content:
      'Lymph node staging: N0: no regional lymph node metastasis. N1: 1-2 regional lymph nodes with metastasis. N2: 3-6 regional lymph nodes with metastasis. N3a: 7-15 regional lymph nodes with metastasis. N3b: 16 or more regional lymph nodes with metastasis. At least 16 lymph nodes should be examined for adequate nodal staging. The lymph node ratio (number of positive nodes/total nodes examined) is an independent prognostic factor.',
    source: 'AJCC Cancer Staging Manual, 8th Edition',
    organization: 'AJCC',
    section: 'Lymph Node Classification',
    page: 208,
    evidenceGrade: 'N/A',
  },

  // ── Additional clinical topics ──
  {
    content:
      'Immunotherapy has transformed the treatment landscape for advanced gastric cancer. The CheckMate 649 trial demonstrated that nivolumab plus chemotherapy significantly improved overall survival compared to chemotherapy alone in patients with PD-L1 CPS ≥ 5 (14.4 vs 11.1 months, HR 0.71). The KEYNOTE-859 trial confirmed the benefit of pembrolizumab plus chemotherapy. For MSI-H/dMMR tumors, immune checkpoint inhibitors show exceptional response rates (>40%).',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'Immunotherapy',
    page: 25,
    evidenceGrade: 'Category 1',
  },
  {
    content:
      'Hereditary diffuse gastric cancer (HDGC) is caused by germline CDH1 mutations (E-cadherin). Lifetime risk of gastric cancer is approximately 70% for men and 56% for women. Prophylactic total gastrectomy is recommended between ages 20-30 for confirmed CDH1 mutation carriers. Female carriers also have an increased risk of lobular breast cancer (lifetime risk ~42%). Genetic counseling and testing are recommended for families meeting clinical criteria.',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'Hereditary Syndromes',
    page: 38,
    evidenceGrade: 'Category 2A',
  },
  {
    content:
      'Radiation therapy in gastric cancer is primarily used in the adjuvant or neoadjuvant setting. The Macdonald regimen (5-FU/leucovorin with chemoradiation) was historically the standard adjuvant approach in North America following the INT-0116 trial. However, in the era of perioperative FLOT and D2 dissection, the role of adjuvant radiation is more limited. Radiation may be considered for R1 resections or for patients who did not receive preoperative chemotherapy.',
    source: 'NCCN Gastric Cancer Guidelines',
    organization: 'NCCN',
    section: 'Radiation Therapy',
    page: 28,
    evidenceGrade: 'Category 2B',
  },
  {
    content:
      'Targeted therapy options for gastric cancer beyond trastuzumab include: trastuzumab deruxtecan (T-DXd) for HER2-positive disease progressing on trastuzumab (DESTINY-Gastric01/02 trials). Ramucirumab (anti-VEGFR2) is approved in second-line setting, alone or with paclitaxel (REGARD/RAINBOW trials). Zolbetuximab (anti-Claudin 18.2) showed benefit in CLDN18.2-positive, HER2-negative tumors (SPOTLIGHT trial). FGFR2b inhibitors are in clinical development.',
    source: 'ESMO Gastric Cancer Guidelines',
    organization: 'ESMO',
    section: 'Targeted Therapies',
    page: 20,
    evidenceGrade: 'I, B',
  },
  {
    content:
      'Prognosis of gastric cancer varies significantly by stage at diagnosis. Five-year relative survival rates: localized disease (stage I-II): 75%. Regional disease (stage III): 35%. Distant metastatic disease (stage IV): 7%. Overall 5-year survival for all stages combined is approximately 36% in Western countries. Early detection programs in Japan and South Korea have led to significantly higher 5-year survival rates (>60%) due to detection at earlier stages.',
    source: 'WHO Classification of Tumours: Digestive System',
    organization: 'WHO',
    section: 'Prognosis',
    page: 70,
  },

  // —— NICE (general medical) ——
  {
    content:
      'Children under 5 years with fever should be assessed using the traffic light framework for risk of serious illness. Red features require urgent emergency assessment, amber features need prompt clinical review, and green features can often be managed with safety-netting advice.',
    source: 'NICE NG143 Fever in under 5s',
    organization: 'NICE',
    section: 'Risk Stratification',
    page: 12,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'For fever in children under 5, antipyretics should not be used solely to reduce body temperature. Paracetamol or ibuprofen can be considered if the child appears distressed, and clinicians should advise against alternating both agents routinely.',
    source: 'NICE NG143 Fever in under 5s',
    organization: 'NICE',
    section: 'Symptom Management',
    page: 15,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'Adults with persistent elevated blood pressure should be confirmed with out-of-office measurements when possible. Management should integrate cardiovascular risk stratification, lifestyle modification, and pharmacologic treatment based on thresholds and risk profile.',
    source: 'NICE NG136 Hypertension in adults',
    organization: 'NICE',
    section: 'Diagnosis and Treatment Thresholds',
    page: 8,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'Chronic pain management should start with a person-centred assessment and shared decision making. Non-pharmacological options, function-focused goals, and regular review of benefit versus harm are central to long-term care planning.',
    source: 'NICE NG193 Chronic pain (primary and secondary) in over 16s',
    organization: 'NICE',
    section: 'Care Planning',
    page: 6,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'Shared decision making should be integrated across the care pathway. Clinicians should discuss options, benefits, harms, and uncertainty in a format patients can understand, then agree on a plan aligned to patient priorities and values.',
    source: 'NICE NG197 Shared decision making',
    organization: 'NICE',
    section: 'Decision Process',
    page: 4,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'Adults with generalized anxiety disorder should receive stepped care: initial psychoeducation and low-intensity interventions, then formal psychological therapies and medication when indicated, with review of response and adverse effects over time.',
    source: 'NICE CG113 Generalised anxiety disorder and panic disorder in adults',
    organization: 'NICE',
    section: 'Stepped Care',
    page: 10,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'When cancer is suspected, referrals should be based on symptom-pattern risk thresholds, including urgent suspected cancer pathways when risk is high. Safety-netting should be documented for non-urgent pathways to avoid delayed diagnosis.',
    source: 'NICE NG12 Suspected cancer: recognition and referral',
    organization: 'NICE',
    section: 'Urgent Referral',
    page: 7,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'Type 2 diabetes management should include individualized HbA1c targets, cardiovascular risk reduction, lifestyle interventions, and medication choices aligned with comorbidity profile, including kidney disease and heart failure considerations.',
    source: 'NICE NG28 Type 2 diabetes in adults: management',
    organization: 'NICE',
    section: 'Treatment Goals',
    page: 11,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'Asthma diagnosis in adults and children should combine clinical assessment with objective tests where possible. Ongoing management should use a stepwise inhaled therapy approach with review of control, adherence, and inhaler technique.',
    source: 'NICE NG80 Asthma: diagnosis, monitoring and chronic asthma management',
    organization: 'NICE',
    section: 'Diagnosis and Stepwise Therapy',
    page: 9,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'Chest pain assessment should rapidly stratify for acute coronary syndrome using history, ECG findings, and troponin testing pathways. Patients with high-risk features require urgent specialist assessment and treatment escalation.',
    source: 'NICE CG95 Chest pain of recent onset',
    organization: 'NICE',
    section: 'Acute Risk Stratification',
    page: 6,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'Sepsis recognition and early management pathways prioritize timely identification of high-risk clinical indicators, rapid escalation, and prompt antimicrobial treatment when severe infection is suspected.',
    source: 'NICE NG51 Sepsis: recognition, diagnosis and early management',
    organization: 'NICE',
    section: 'Early Recognition',
    page: 5,
    evidenceLevel: 'Guideline Recommendation',
  },
  {
    content:
      'Antimicrobial stewardship should optimize prescribing decisions by matching agent choice, dose, route, and duration to likely pathogen and severity while reducing unnecessary broad-spectrum use and resistance pressure.',
    source: 'NICE NG15 Antimicrobial stewardship',
    organization: 'NICE',
    section: 'Prescribing Principles',
    page: 4,
    evidenceLevel: 'Guideline Recommendation',
  },
];

function generateId(index: number): string {
  return `seed-chunk-${String(index).padStart(4, '0')}`;
}

async function main() {
  console.log(`Seeding ChromaDB with ${SEED_DATA.length} guideline chunks...`);

  const chunks: DocumentChunk[] = SEED_DATA.map((entry, i) => {
    const resolved = resolveGuidelineMetadata({
      filename: `${entry.source}.pdf`,
      provided: {
        source: entry.source,
        organization: entry.organization,
        specialty: inferSpecialty(entry.source),
        publisher: entry.organization,
        guidelineType: inferGuidelineType(entry.source),
        publicationDate: entry.publicationDate,
        evidenceLevel: entry.evidenceLevel ?? entry.evidenceGrade,
      },
      fallbackSpecialty: inferSpecialty(entry.source),
    });

    if (!resolved.metadata) {
      throw new Error(`Invalid seed metadata for "${entry.source}": ${resolved.errors.join(', ')}`);
    }

    return {
      id: generateId(i),
      content: entry.content,
      metadata: {
        ...toChunkMetadata(resolved.metadata),
        section: entry.section,
        page: entry.page,
        evidenceGrade: entry.evidenceGrade,
      },
    };
  });

  console.log('Generating embeddings via Gemini...');
  const embeddings = await embedTexts(chunks.map((c) => c.content), { profile: 'ingest' });
  console.log(`Generated ${embeddings.length} embeddings.`);

  console.log('Storing in ChromaDB...');
  await addDocuments(chunks, embeddings);

  const count = await getCollectionCount();
  console.log(`Done! ChromaDB now has ${count} document chunks.`);
  console.log('You can now ask questions in the Q&A chat.');
}

main().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
