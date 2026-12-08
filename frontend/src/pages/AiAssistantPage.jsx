import { Lightbulb } from 'lucide-react';
import AiSuggestionsPanel from '../components/AiSuggestionsPanel';
import AiTaskInput from '../components/AiTaskInput';

export default function AiAssistantPage({
  tasks,
  onParseAiTask,
  onConfirmAiTask,
  onFetchSuggestions,
  onEditTask,
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#493B35]">
          AI Assistant
        </h1>
        <p className="text-sm text-[#78665E] mt-0.5">
          Convert natural language notes into structured tasks and get smart prioritization
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <AiTaskInput
            onParseTask={onParseAiTask}
            onConfirmSave={onConfirmAiTask}
          />

          <section className="tf-card p-5" aria-labelledby="ai-tips-heading">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#FFF0E9] flex items-center justify-center">
                <Lightbulb aria-hidden="true" className="w-4 h-4 text-[#B55C43]" />
              </div>
              <h2
                id="ai-tips-heading"
                className="text-base font-semibold text-[#493B35]"
              >
                Tips for Accurate Extraction
              </h2>
            </div>

            <ul className="space-y-2 text-sm text-[#6A5A53] list-disc pl-5">
              <li>
                Include urgency words like <strong>urgent</strong>,{' '}
                <strong>very important</strong>, or <strong>low priority</strong> so AI
                sets the right priority level.
              </li>
              <li>
                Specify clear dates such as <strong>tomorrow</strong>,{' '}
                <strong>today</strong>, or <strong>2026-12-10</strong>. Ambiguous terms
                like &ldquo;soon&rdquo; will ask you for clarification instead of guessing.
              </li>
              <li>
                You can always review and adjust the title, category, priority, and
                deadline before saving.
              </li>
            </ul>
          </section>
        </div>

        <div className="lg:col-span-5">
          <AiSuggestionsPanel
            tasks={tasks}
            onFetchSuggestions={onFetchSuggestions}
            onSelectTask={(id) => {
              const target = tasks.find((t) => t.id === id);
              if (target) onEditTask(target);
            }}
          />
        </div>
      </div>
    </div>
  );
}
