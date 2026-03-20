export function Footer() {
  return (
    <footer className="border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <p className="text-xs text-gray-500 dark:text-gray-400 text-center leading-relaxed">
          <strong>Medical Disclaimer:</strong> This system is for informational purposes only.
          It does not provide medical advice, diagnosis, or treatment.
          Always consult a qualified healthcare professional.
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 text-center mt-2">
          Powered by NCCN, ESMO, Japanese Gastric Cancer Treatment Guidelines, WHO/IARC
        </p>
      </div>
    </footer>
  );
}
