import { retrieveGroundedChunks } from '../src/lib/retrieval';

type AuditCase = {
  label: string;
  query: string;
};

const CASES: AuditCase[] = [
  {
    label: 'General diagnosis-oriented (sepsis)',
    query: 'What are early sepsis red flags and when should escalation occur?',
  },
  {
    label: 'General treatment-oriented (diabetes)',
    query: 'How does NICE recommend setting HbA1c targets in type 2 diabetes management?',
  },
  {
    label: 'General diagnosis workflow (hypertension)',
    query: 'How should hypertension diagnosis be confirmed before starting treatment?',
  },
  {
    label: 'General respiratory workflow (asthma/COPD)',
    query: 'What objective tests are used to confirm asthma or COPD diagnosis?',
  },
  {
    label: 'General perioperative guidance',
    query: 'What guidance supports safer perioperative monitoring and sedation workflows?',
  },
  {
    label: 'Gastric control case (should still work)',
    query: 'What treatment options are recommended for advanced gastric cancer with HER2 positivity?',
  },
  {
    label: 'General confirmatory testing workflow',
    query: 'According to NICE guidance, what confirmatory tests are recommended before starting definitive treatment?',
  },
  {
    label: 'Irrelevant query stress test',
    query: 'How should I train for a marathon in 12 weeks?',
  },
];

async function runCase(item: AuditCase) {
  const chunks = await retrieveGroundedChunks({
    query: item.query,
    topK: 6,
    maxCandidates: 30,
    minScore: 5,
  });

  const top = chunks.slice(0, 5);
  console.log(`\n=== ${item.label} ===`);
  console.log(`Query: ${item.query}`);
  if (top.length === 0) {
    console.log('No strong grounded matches found.');
    return;
  }

  top.forEach((chunk, index) => {
    console.log(
      `${index + 1}. score=${chunk.score.toFixed(1)} | source=${chunk.metadata.source} | section=${chunk.metadata.section}`,
    );
  });
}

async function main() {
  console.log('Running retrieval audit cases...');
  for (const item of CASES) {
    await runCase(item);
  }
}

main().catch((error) => {
  console.error('Retrieval audit failed:', error);
  process.exit(1);
});
