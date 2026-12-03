'use client';

import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { PortfolioProject } from '../../_lib/types';

interface AddProjectModalProps {
  isOpen: boolean;
  nextOrder: number;
  onClose: () => void;
  onAdd: (project: PortfolioProject) => void;
}

export function AddProjectModal({
  isOpen,
  nextOrder,
  onClose,
  onAdd,
}: AddProjectModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Project title is required.');
      return;
    }

    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const customProject: PortfolioProject = {
      repoId: -Date.now(),
      title: trimmedTitle,
      description: {
        value: description.trim(),
        isEdited: true,
      },
      tags,
      repoUrl: repoUrl.trim(),
      liveUrl: liveUrl.trim(),
      visible: true,
      order: nextOrder,
      score: 0,
      isMissing: false,
    };

    onAdd(customProject);
    setTitle('');
    setDescription('');
    setRepoUrl('');
    setLiveUrl('');
    setTagsInput('');
    setError(null);
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-project-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#232936] bg-[#151922] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h3
            id="add-project-modal-title"
            className="text-base font-semibold text-[#F8FAFC]"
          >
            Add Custom Project
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#0B0D12] hover:text-[#F8FAFC] transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="custom-project-title"
              className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8] mb-1.5"
            >
              Project Title *
            </label>
            <input
              id="custom-project-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Distributed Task Queue"
              className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
            />
          </div>

          <div>
            <label
              htmlFor="custom-project-desc"
              className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8] mb-1.5"
            >
              Description
            </label>
            <textarea
              id="custom-project-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="High-throughput worker orchestration engine written in TypeScript and Redis."
              className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="custom-project-repo"
                className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8] mb-1.5"
              >
                Repository URL
              </label>
              <input
                id="custom-project-repo"
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/user/repo"
                className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
              />
            </div>

            <div>
              <label
                htmlFor="custom-project-live"
                className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8] mb-1.5"
              >
                Live Demo URL
              </label>
              <input
                id="custom-project-live"
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://demo.yourdomain.dev"
                className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="custom-project-tags"
              className="block text-xs font-medium uppercase tracking-wider text-[#94A3B8] mb-1.5"
            >
              Tech Stack Tags{' '}
              <span className="text-[#64748B] normal-case">(comma-separated)</span>
            </label>
            <input
              id="custom-project-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="TypeScript, Next.js, Redis"
              className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#232936] bg-[#0B0D12] px-4 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-4 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#bef264] transition"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Project</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
