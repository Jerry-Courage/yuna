import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { toast } from "sonner";
import {
  Filter,
  FileText,
  CheckCircle2,
  Download,
  Calendar,
  Layers,
  ExternalLink,
  X,
} from "lucide-react";
import { useState, useMemo } from "react";

export const Route = createFileRoute("/past-papers")({
  head: () => ({ meta: [{ title: "Past Paper Archive — ExamGlow" }] }),
  component: PastPapers,
});

type Paper = {
  subject: string;
  session: string;
  year: string;
  code: string;
  paper: string;
  paperNum: string;
  diff: "Easy" | "Medium" | "Hard";
};

const allPapers: Paper[] = [
  { subject: "Biology", session: "May/June 2023", year: "2023", code: "0610/42", paper: "Paper 4", paperNum: "4", diff: "Hard" },
  { subject: "Biology", session: "May/June 2023", year: "2023", code: "0610/22", paper: "Paper 2", paperNum: "2", diff: "Medium" },
  { subject: "Biology", session: "Feb/Mar 2023", year: "2023", code: "0610/42", paper: "Paper 4", paperNum: "4", diff: "Medium" },
  { subject: "Biology", session: "Oct/Nov 2022", year: "2022", code: "0610/41", paper: "Paper 4", paperNum: "4", diff: "Easy" },
  { subject: "Biology", session: "May/June 2022", year: "2022", code: "0610/62", paper: "Paper 6", paperNum: "6", diff: "Hard" },
  { subject: "Biology", session: "Oct/Nov 2021", year: "2021", code: "0610/42", paper: "Paper 4", paperNum: "4", diff: "Medium" },
  { subject: "Biology", session: "May/June 2021", year: "2021", code: "0610/21", paper: "Paper 2", paperNum: "2", diff: "Easy" },
  { subject: "Biology", session: "Oct/Nov 2020", year: "2020", code: "0610/41", paper: "Paper 4", paperNum: "4", diff: "Medium" },
  { subject: "Chemistry", session: "May/June 2023", year: "2023", code: "0620/42", paper: "Paper 4", paperNum: "4", diff: "Hard" },
  { subject: "Chemistry", session: "Oct/Nov 2022", year: "2022", code: "0620/22", paper: "Paper 2", paperNum: "2", diff: "Medium" },
  { subject: "Chemistry", session: "May/June 2022", year: "2022", code: "0620/41", paper: "Paper 4", paperNum: "4", diff: "Medium" },
  { subject: "Chemistry", session: "Oct/Nov 2021", year: "2021", code: "0620/61", paper: "Paper 6", paperNum: "6", diff: "Hard" },
  { subject: "Chemistry", session: "May/June 2021", year: "2021", code: "0620/21", paper: "Paper 2", paperNum: "2", diff: "Easy" },
  { subject: "Physics", session: "May/June 2023", year: "2023", code: "0625/42", paper: "Paper 4", paperNum: "4", diff: "Hard" },
  { subject: "Physics", session: "Oct/Nov 2022", year: "2022", code: "0625/22", paper: "Paper 2", paperNum: "2", diff: "Medium" },
  { subject: "Physics", session: "May/June 2022", year: "2022", code: "0625/61", paper: "Paper 6", paperNum: "6", diff: "Medium" },
  { subject: "Physics", session: "Oct/Nov 2021", year: "2021", code: "0625/41", paper: "Paper 4", paperNum: "4", diff: "Hard" },
  { subject: "Physics", session: "May/June 2021", year: "2021", code: "0625/22", paper: "Paper 2", paperNum: "2", diff: "Easy" },
  { subject: "Mathematics", session: "May/June 2023", year: "2023", code: "0580/42", paper: "Paper 4", paperNum: "4", diff: "Hard" },
  { subject: "Mathematics", session: "Oct/Nov 2022", year: "2022", code: "0580/22", paper: "Paper 2", paperNum: "2", diff: "Medium" },
  { subject: "Mathematics", session: "May/June 2022", year: "2022", code: "0580/41", paper: "Paper 4", paperNum: "4", diff: "Easy" },
  { subject: "Mathematics", session: "Oct/Nov 2021", year: "2021", code: "0580/42", paper: "Paper 4", paperNum: "4", diff: "Medium" },
  { subject: "Mathematics", session: "May/June 2021", year: "2021", code: "0580/21", paper: "Paper 2", paperNum: "2", diff: "Easy" },
];

const YEARS = ["2023", "2022", "2021", "2020", "2019", "2018"];
const SUBJECTS = ["Biology", "Chemistry", "Physics", "Mathematics"];
const PAPER_TYPES = ["Paper 2 (MCQ)", "Paper 4 (Theory)", "Paper 6 (Alt. Practical)"];

const paperNumMap: Record<string, string> = {
  "Paper 2 (MCQ)": "2",
  "Paper 4 (Theory)": "4",
  "Paper 6 (Alt. Practical)": "6",
};

const diffColor: Record<string, string> = {
  Easy: "text-green-600 bg-green-50 border-green-200",
  Medium: "text-orange-600 bg-orange-50 border-orange-200",
  Hard: "text-red-600 bg-red-50 border-red-200",
};

function PastPapers() {
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedYears, setSelectedYears] = useState<string[]>([]);
  const [selectedPapers, setSelectedPapers] = useState<string[]>([]);
  const [searchCode, setSearchCode] = useState("");

  const toggle = (arr: string[], setArr: (v: string[]) => void, val: string) => {
    setArr(arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val]);
  };

  const clearAll = () => {
    setSelectedSubjects([]);
    setSelectedYears([]);
    setSelectedPapers([]);
    setSearchCode("");
  };

  const handleDownload = (paper: Paper, type: "question" | "mark" | "examiner") => {
    const typeLabel = type === "question" ? "Question Paper" : type === "mark" ? "Mark Scheme" : "Examiner Report";
    // In production these would be real PDF links from a CDN/storage bucket.
    // For now we show a toast explaining the demo state.
    toast.info(`${typeLabel} — ${paper.subject} ${paper.code}`, {
      description: "PDF download coming soon. Check the official Cambridge website for now.",
      duration: 4000,
    });
  };

  const filtered = useMemo(() => {
    return allPapers.filter((p) => {
      if (selectedSubjects.length > 0 && !selectedSubjects.includes(p.subject)) return false;
      if (selectedYears.length > 0 && !selectedYears.includes(p.year)) return false;
      if (selectedPapers.length > 0) {
        const paperNums = selectedPapers.map((pt) => paperNumMap[pt]);
        if (!paperNums.includes(p.paperNum)) return false;
      }
      if (searchCode && !p.code.toLowerCase().includes(searchCode.toLowerCase()) && !p.subject.toLowerCase().includes(searchCode.toLowerCase())) return false;
      return true;
    });
  }, [selectedSubjects, selectedYears, selectedPapers, searchCode]);

  const activeTags = [
    ...selectedSubjects,
    ...selectedYears,
    ...selectedPapers,
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Header authed />
      <section className="bg-pink-soft text-center py-14 px-6">
        <span className="text-xs px-3 py-1 rounded-full bg-white text-primary font-semibold">Resource Hub</span>
        <h1 className="font-display text-4xl mt-3">Past Paper Archive</h1>
        <p className="text-foreground/70 mt-2 max-w-2xl mx-auto">
          Master your exams with our comprehensive collection of IGCSE past papers. Filter by subject, year, or paper type.
        </p>
      </section>

      <main className="max-w-7xl mx-auto w-full px-6 py-10 grid md:grid-cols-[280px_1fr] gap-8">
        <aside className="bg-white border border-border rounded-2xl p-5 h-fit sticky top-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold flex items-center gap-2">
              <Filter className="w-4 h-4 text-primary" /> Filters
            </h3>
            {activeTags.length > 0 && (
              <button onClick={clearAll} className="text-xs text-primary">Clear all</button>
            )}
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold">Search Code / Subject</p>
            <input
              className="mt-1 w-full border border-border rounded-lg px-3 py-2 text-sm"
              placeholder="🔍  e.g. 0610 or Biology"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
            />
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold">Subject</p>
            <div className="mt-2 space-y-1.5 text-sm">
              {SUBJECTS.map((s) => (
                <label key={s} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedSubjects.includes(s)}
                    onChange={() => toggle(selectedSubjects, setSelectedSubjects, s)}
                    className="accent-pink-400"
                  />
                  {s}
                </label>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold">Year Range</p>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-sm">
              {YEARS.map((y) => (
                <label key={y} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedYears.includes(y)}
                    onChange={() => toggle(selectedYears, setSelectedYears, y)}
                    className="accent-pink-400"
                  />
                  {y}
                </label>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold">Paper Type</p>
            <div className="mt-2 space-y-1.5 text-sm">
              {PAPER_TYPES.map((pt) => (
                <label key={pt} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPapers.includes(pt)}
                    onChange={() => toggle(selectedPapers, setSelectedPapers, pt)}
                    className="accent-pink-400"
                  />
                  {pt}
                </label>
              ))}
            </div>
          </div>
        </aside>

        <section>
          <div className="flex flex-wrap justify-between items-center gap-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              {activeTags.length > 0 && (
                <>
                  <span className="text-foreground/60">Active:</span>
                  {activeTags.map((t) => (
                    <span key={t} className="px-2 py-1 rounded-full bg-pink-softer text-primary text-xs flex items-center gap-1">
                      {t}
                      <button
                        onClick={() => {
                          if (selectedSubjects.includes(t)) toggle(selectedSubjects, setSelectedSubjects, t);
                          else if (selectedYears.includes(t)) toggle(selectedYears, setSelectedYears, t);
                          else toggle(selectedPapers, setSelectedPapers, t);
                        }}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </>
              )}
            </div>
            <span className="text-xs text-foreground/60">
              Showing <b>{filtered.length}</b> result{filtered.length !== 1 ? "s" : ""}
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-12 text-center py-16 text-foreground/40">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p className="font-semibold">No papers match your filters</p>
              <p className="text-sm mt-1">Try removing some filters to see more results.</p>
              <button onClick={clearAll} className="mt-4 px-4 py-2 rounded-full border border-border text-sm hover:bg-muted">
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {filtered.map((p, i) => (
                <div key={`${p.code}-${i}`} className="bg-white border border-border rounded-2xl p-4 flex items-center gap-4">
                  <div className="bg-pink-softer rounded-xl w-16 h-16 flex flex-col items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="text-xs font-bold text-primary">{p.year}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-display font-bold">{p.session}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${diffColor[p.diff]}`}>
                        {p.diff}
                      </span>
                    </div>
                    <div className="flex gap-4 text-xs text-foreground/60 mt-1 flex-wrap">
                      <span className="flex items-center gap-1">
                        <FileText className="w-3 h-3" /> {p.subject} ({p.code})
                      </span>
                      <span className="flex items-center gap-1">
                        <Layers className="w-3 h-3" /> {p.paper}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <div className="flex gap-2 flex-wrap justify-end">
                      <button 
                        onClick={() => handleDownload(p, "question")}
                        className="px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-xs inline-flex items-center gap-1 hover:bg-primary/90"
                      >
                        <FileText className="w-3 h-3" /> Question Paper
                      </button>
                      <button 
                        onClick={() => handleDownload(p, "mark")}
                        className="px-3 py-1.5 rounded-full border border-border text-xs inline-flex items-center gap-1 hover:bg-muted"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Mark Scheme
                      </button>
                    </div>
                    <button 
                      onClick={() => handleDownload(p, "examiner")}
                      className="text-xs text-foreground/60 inline-flex items-center gap-1 hover:text-primary"
                    >
                      <Download className="w-3 h-3" /> Examiner Report
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-10 rounded-2xl bg-lavender-soft p-6 flex items-center gap-6">
            <div className="flex-1">
              <h3 className="font-display text-xl text-lavender">Can't find a specific paper?</h3>
              <p className="text-sm text-foreground/60 mt-2">
                Our library is updated regularly. Let us know if a specific series is missing!
              </p>
              <button 
                onClick={() => toast.info("Paper request noted!", { description: "We'll add it to our next update. Check back soon." })}
                className="mt-4 px-4 py-2 rounded-full bg-lavender text-white text-sm hover:bg-lavender/90"
              >
                Request a Paper
              </button>
            </div>
            <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center flex-shrink-0">
              <ExternalLink className="w-8 h-8 text-lavender" />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
