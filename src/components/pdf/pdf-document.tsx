import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { Citation, Message } from '@/types';

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Helvetica',
    fontSize: 11,
    color: '#0f172a',
  },
  title: {
    fontSize: 20,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 10,
    color: '#475569',
    marginBottom: 10,
  },
  notice: {
    fontSize: 9,
    color: '#64748b',
    marginBottom: 18,
  },
  message: {
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  role: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 4,
  },
  content: {
    lineHeight: 1.45,
  },
  sectionTitle: {
    marginTop: 18,
    marginBottom: 8,
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
  },
  citation: {
    marginBottom: 8,
    padding: 8,
    backgroundColor: '#f8fafc',
  },
  citationMeta: {
    fontSize: 9,
    color: '#334155',
    marginBottom: 2,
  },
});

interface PDFDocumentProps {
  title: string;
  messages: Message[];
  citations: Citation[];
  exportDate: string;
}

export function PDFDocument({ title, messages, citations, exportDate }: PDFDocumentProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>GastroGuide AI</Text>
        <Text style={styles.subtitle}>
          {title} | Exported {exportDate}
        </Text>
        <Text style={styles.notice}>
          This document is informational only and should not replace clinician judgment or individualized medical advice.
        </Text>

        {messages.map((message) => (
          <View key={message.id} style={styles.message}>
            <Text style={styles.role}>{message.role === 'user' ? 'Question' : 'Answer'}</Text>
            <Text style={styles.content}>{message.content}</Text>
          </View>
        ))}

        {citations.length ? (
          <>
            <Text style={styles.sectionTitle}>Citations</Text>
            {citations.map((citation) => (
              <View key={`${citation.id}-${citation.source}`} style={styles.citation}>
                <Text style={styles.citationMeta}>
                  [{citation.id}] {citation.source}
                </Text>
                <Text style={styles.citationMeta}>
                  Page {citation.page} | {citation.section}
                </Text>
                <Text>{citation.excerpt}</Text>
              </View>
            ))}
          </>
        ) : null}
      </Page>
    </Document>
  );
}
