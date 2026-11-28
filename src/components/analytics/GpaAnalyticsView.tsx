import React, { useMemo, useState } from 'react';
import { Plus, Trash2, TrendingUp, AlertCircle } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { cn } from '@/src/lib/utils';
import {
  calculateCgpa,
  calculateSemesterGpa,
  predictFutureGpa,
  type CourseGradeInput,
  type GpaModelType,
} from '@/src/lib/academics';
import { PRIOR_SEMESTERS } from '@/src/data/seedData';

interface GpaAnalyticsViewProps {
  gpaCourses: CourseGradeInput[];
  onChangeGpaCourses: (next: CourseGradeInput[]) => void;
}

export function GpaAnalyticsView({ gpaCourses, onChangeGpaCourses }: GpaAnalyticsViewProps) {
  const [weeklyStudyHours, setWeeklyStudyHours] = useState(25);
  const [modelType, setModelType] = useState<GpaModelType>('linear');
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newCredits, setNewCredits] = useState(3);
  const [newGrade, setNewGrade] = useState(3.7);

  const currentSemGpa = useMemo(() => calculateSemesterGpa(gpaCourses), [gpaCourses]);
  const overallCgpa = useMemo(
    () => calculateCgpa(PRIOR_SEMESTERS, gpaCourses),
    [gpaCourses]
  );

  const prediction = useMemo(
    () =>
      predictFutureGpa({
        priorSemesters: PRIOR_SEMESTERS.map((s) => s.gpa),
        currentCourses: gpaCourses,
        weeklyStudyHours,
        modelType,
      }),
    [gpaCourses, weeklyStudyHours, modelType]
  );

  function updateCourseField(
    id: string,
    field: 'credits' | 'gradePoints' | 'internalScore' | 'attendancePct',
    val: number
  ) {
    onChangeGpaCourses(
      gpaCourses.map((c) => (c.id === id ? { ...c, [field]: Number.isNaN(val) ? 0 : val } : c))
    );
  }

  function handleAddCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!newCode.trim() || !newTitle.trim()) return;
    onChangeGpaCourses([
      ...gpaCourses,
      {
        id: `g-${Date.now()}`,
        code: newCode.trim().toUpperCase(),
        title: newTitle.trim(),
        credits: Math.max(1, newCredits),
        gradePoints: Math.min(4, Math.max(0, newGrade)),
        internalScore: 84,
        attendancePct: 86,
      },
    ]);
    setNewCode('');
    setNewTitle('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            GPA Analytics &amp; ML Predictor
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Interactive semester GPA/CGPA calculator paired with Linear, Random Forest, and Gradient Boosting forecasting
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#EEF2F7] p-1">
          {(
            [
              { id: 'linear' as const, label: 'Linear Regression' },
              { id: 'random_forest' as const, label: 'Random Forest' },
              { id: 'gradient_boosting' as const, label: 'Gradient Boosting' },
            ]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModelType(m.id)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                modelType === m.id ? 'bg-[#0F2544] text-white' : 'text-[#5B6B82] hover:text-[#0B192C]'
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 bg-[#EFF6FF] border-[#BFDBFE]">
          <p className="text-xs font-semibold text-[#0F2544]">Current Semester GPA</p>
          <p className="mt-2 font-display text-3xl font-bold text-[#0B192C] tabular-nums">
            {currentSemGpa.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-[#475569]">Weighted across {gpaCourses.length} subjects</p>
        </Card>

        <Card className="p-5 bg-[#0F2544] text-white border-transparent">
          <p className="text-xs font-semibold text-[#93C5FD]">Cumulative CGPA</p>
          <p className="mt-2 font-display text-3xl font-bold text-white tabular-nums">
            {overallCgpa.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-[#CBD5E1]">Semesters 1–6 combined</p>
        </Card>

        <Card className="p-5 bg-[#E0ECFF] border-[#BFDBFE]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              Predicted Next GPA ({prediction.modelLabel.split(' ')[0]})
            </p>
            <TrendingUp className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-[#0B192C] tabular-nums">
            {prediction.estimatedGpa.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-[#334155] tabular-nums">
            Estimated range: {prediction.lowBound.toFixed(2)} – {prediction.highBound.toFixed(2)}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Interactive Calculator Table */}
        <Card className="lg:col-span-7 p-5 space-y-4">
          <CardHeader className="p-0">
            <CardTitle>Semester Grade &amp; Internal Simulator</CardTitle>
          </CardHeader>

          <div className="space-y-2.5">
            {gpaCourses.map((course) => (
              <div
                key={course.id}
                className="grid grid-cols-12 items-center gap-2 rounded-xl bg-[#F8FAFC] p-3 text-xs"
              >
                <div className="col-span-12 sm:col-span-4 min-w-0">
                  <p className="font-semibold text-[#0B192C] truncate">
                    {course.code} · {course.title}
                  </p>
                  <p className="text-[11px] text-[#5B6B82] tabular-nums">
                    Attendance: {course.attendancePct}%
                  </p>
                </div>

                <div className="col-span-4 sm:col-span-2">
                  <label className="block text-[10px] text-[#5B6B82] mb-0.5">Credits</label>
                  <Input
                    type="number"
                    min={1}
                    max={6}
                    value={course.credits}
                    onChange={(e) =>
                      updateCourseField(course.id, 'credits', Number(e.target.value))
                    }
                    className="h-8 text-xs tabular-nums"
                    aria-label={`${course.code} credits`}
                  />
                </div>

                <div className="col-span-4 sm:col-span-2">
                  <label className="block text-[10px] text-[#5B6B82] mb-0.5">Grade (0-4)</label>
                  <Input
                    type="number"
                    step="0.1"
                    min={0}
                    max={4}
                    value={course.gradePoints}
                    onChange={(e) =>
                      updateCourseField(course.id, 'gradePoints', Number(e.target.value))
                    }
                    className="h-8 text-xs tabular-nums"
                    aria-label={`${course.code} grade points`}
                  />
                </div>

                <div className="col-span-3 sm:col-span-3">
                  <label className="block text-[10px] text-[#5B6B82] mb-0.5">Internal %</label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={course.internalScore}
                    onChange={(e) =>
                      updateCourseField(course.id, 'internalScore', Number(e.target.value))
                    }
                    className="h-8 text-xs tabular-nums"
                    aria-label={`${course.code} internal score`}
                  />
                </div>

                <div className="col-span-1 flex justify-end">
                  <button
                    type="button"
                    aria-label={`Remove ${course.code}`}
                    onClick={() =>
                      onChangeGpaCourses(gpaCourses.filter((c) => c.id !== course.id))
                    }
                    className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-white hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddCourse}
            className="grid grid-cols-12 gap-2 pt-3 border-t border-[#E2E8F0] items-end"
          >
            <div className="col-span-4 sm:col-span-2">
              <label className="block text-[10px] text-[#5B6B82] mb-1">Code</label>
              <Input
                placeholder="CS320"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="col-span-8 sm:col-span-4">
              <label className="block text-[10px] text-[#5B6B82] mb-1">Subject Title</label>
              <Input
                placeholder="Course title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <label className="block text-[10px] text-[#5B6B82] mb-1">Credits</label>
              <Input
                type="number"
                min={1}
                max={6}
                value={newCredits}
                onChange={(e) => setNewCredits(Number(e.target.value))}
                className="h-9 text-xs tabular-nums"
                aria-label="New course credits"
              />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <label className="block text-[10px] text-[#5B6B82] mb-1">Grade (0-4)</label>
              <Input
                type="number"
                step="0.1"
                min={0}
                max={4}
                value={newGrade}
                onChange={(e) => setNewGrade(Number(e.target.value))}
                className="h-9 text-xs tabular-nums"
                aria-label="New course grade"
              />
            </div>
            <Button type="submit" size="sm" className="col-span-4 sm:col-span-2 h-9">
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </form>
        </Card>

        {/* ML Predictor & Trend Panel */}
        <Card className="lg:col-span-5 p-5 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              {prediction.modelLabel} &amp; Sensitivity
            </h2>
            <p className="mt-1 text-xs text-[#5B6B82]">{prediction.confidenceNote}</p>
          </div>

          <div className="grid grid-cols-6 gap-2 items-end h-28 pt-2">
            {[...PRIOR_SEMESTERS, { semester: 'Pred', gpa: prediction.estimatedGpa }].map(
              (sem, idx) => {
                const isPred = idx === PRIOR_SEMESTERS.length;
                return (
                  <div key={sem.semester} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-semibold tabular-nums text-[#0B192C]">
                      {sem.gpa.toFixed(2)}
                    </span>
                    <div
                      className={`w-full rounded-t-lg ${
                        isPred ? 'bg-[#0F2544]' : 'bg-[#93C5FD]'
                      }`}
                      style={{ height: `${Math.round((sem.gpa / 4) * 72)}%` }}
                    />
                    <span className="text-[10px] text-[#5B6B82]">{sem.semester}</span>
                  </div>
                );
              }
            )}
          </div>

          <div className="rounded-xl bg-[#F4F7FB] p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="study-hours-slider" className="font-semibold text-[#0B192C]">
                Weekly Focused Study Hours
              </label>
              <span className="font-mono font-semibold tabular-nums">{weeklyStudyHours} hrs/wk</span>
            </div>
            <input
              id="study-hours-slider"
              type="range"
              min={8}
              max={40}
              value={weeklyStudyHours}
              onChange={(e) => setWeeklyStudyHours(Number(e.target.value))}
              className="w-full accent-[#1D4ED8] cursor-pointer"
            />
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#0B192C]">Subject Weakness Detection</h3>
            {prediction.weakestCourses.length === 0 ? (
              <p className="text-xs text-[#15803D] bg-[#DCFCE7] rounded-xl px-3.5 py-2.5">
                All active subjects are tracking above target internal and attendance thresholds.
              </p>
            ) : (
              prediction.weakestCourses.map((w) => (
                <div
                  key={w.code}
                  className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center gap-1.5 font-semibold text-[#92400E]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {w.code} · {w.title}
                    </span>
                  </div>
                  <p className="text-[#78350F]">{w.reason}</p>
                  <p className="text-[#475569]">{w.suggestedFocus}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
