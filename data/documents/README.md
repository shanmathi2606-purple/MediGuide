Place medical guideline PDFs in this folder (for example: NICE, NCCN, WHO, ESMO).

This project is now configured for a NICE-first, general-medical corpus while keeping gastric sources supported.

## Metadata requirements

Ingestion enforces metadata for each PDF:
- `source`
- `organization`
- `specialty`
- `publisher`
- `guidelineType`

Optional:
- `publicationDate` (`YYYY` / `YYYY-MM` / `YYYY-MM-DD`)
- `evidenceLevel`

## How metadata is resolved

1. Exact filename key match in `metadata.json`.
2. Case-insensitive exact filename match.
3. Normalized filename match (lowercase, removes spaces/underscores/hyphens/brackets).
4. NICE/guideline code match (for example `NG51`, `NG28`, `NG136`, `NG80`, `NG115`, `NG12`, `NG180`, `NG143`, `HTG607`).
5. Alias match from `metadata.json` entry `aliases`.
6. If no manifest match: inferred from PDF text (organization, guideline code, first-page heading/title).
7. If text inference is weak: inferred from filename pattern (`NGxx`, `HTGxxx`, `NICE`, etc.).
8. If still unresolved in relaxed mode: fallback defaults are applied.

Fallback defaults (relaxed mode):
- `source`: filename-derived title
- `organization`: `unknown`
- `publisher`: `unknown`
- `specialty`: `general`
- `guidelineType`: `unknown`

Strict mode:
- Enable with `INGEST_STRICT_METADATA=true` before `npm run ingest`.
- In strict mode, unresolved/placeholder metadata fails ingestion.

## NICE-first general-medical set

Use these filenames for coverage across multiple clinical areas:
- `nice-ng51-sepsis-recognition-diagnosis-early-management.pdf`
- `nice-ng28-type-2-diabetes-in-adults-management.pdf`
- `nice-ng136-hypertension-in-adults-diagnosis-management.pdf`
- `nice-ng80-asthma-diagnosis-monitoring-chronic-management.pdf`
- `nice-ng115-copd-in-over-16s-diagnosis-management.pdf`
- `nice-ng12-suspected-cancer-recognition-referral.pdf`
- `nice-ng180-perioperative-care-in-adults.pdf`
- `nice-ng143-fever-in-under-5s.pdf`

`metadata.json` already contains prepared entries for this set and existing NICE HTG sources.
Each entry can also include `aliases` to support flexible filename matching.

Example entry with aliases:

```json
{
  "nice-ng51-sepsis-recognition-diagnosis-early-management.pdf": {
    "source": "NICE NG51 Sepsis: recognition, diagnosis and early management",
    "organization": "NICE",
    "specialty": "general",
    "publisher": "NICE",
    "guidelineType": "clinical-guideline",
    "publicationDate": "2016-07",
    "aliases": ["NG51", "sepsis", "sepsis recognition"]
  }
}
```

## Expansion and validation workflow

1. Add the PDFs to this folder using the filenames above.
2. Run ingestion:
   - `npm run ingest`
3. Run seed (keeps seeded gastric + NICE baseline):
   - `npm run seed`
4. Run retrieval audit:
   - `npm run audit:retrieval`
5. In the app, validate both relevant and irrelevant behavior:
   - Sepsis: `What are high-risk sepsis indicators and when should escalation occur?`
   - Diabetes: `How does NICE recommend setting HbA1c targets in type 2 diabetes?`
   - Hypertension: `How should hypertension diagnosis be confirmed before treatment?`
   - Asthma/COPD: `What objective tests support asthma or COPD diagnosis?`
   - Irrelevant query check: `How should I train for a marathon in 12 weeks?`

Expected:
- Relevant medical questions ground to indexed NICE chunks with citations.
- Irrelevant questions in RAG mode return insufficient-context behavior (not fabricated grounding).

## Notes

- NICE codes such as `NGxx`, `CGxx`, `QSxx`, `TAxx`, `MTGxx`, `DGxx`, `IPGxx`, `HTGxxx` are auto-detected.
- Keep filenames stable; use explicit `metadata.json` entries for ambiguous files.
