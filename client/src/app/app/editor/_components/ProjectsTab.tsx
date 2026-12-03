'use client';

import React, { useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Eye,
  EyeOff,
  GripVertical,
  Plus,
} from 'lucide-react';
import type { Portfolio, PortfolioProject } from '../../_lib/types';
import { AddProjectModal } from './AddProjectModal';

interface ProjectsTabProps {
  portfolio: Portfolio;
  onChange: (updater: (prev: Portfolio) => Portfolio) => void;
}

interface SortableProjectCardProps {
  project: PortfolioProject;
  sortableId: string;
  onUpdate: (updated: PortfolioProject) => void;
}

function SortableProjectCard({
  project,
  sortableId,
  onUpdate,
}: SortableProjectCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sortableId });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-xl border bg-[#151922] p-4 space-y-3 transition ${
        isDragging
          ? 'border-[#A3E635] shadow-2xl opacity-90 z-10'
          : project.visible
          ? 'border-[#232936]'
          : 'border-[#232936]/60 opacity-65'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            aria-label={`Reorder ${project.title}`}
            className="cursor-grab active:cursor-grabbing rounded p-1 text-[#64748B] hover:text-[#F8FAFC] hover:bg-[#0B0D12]"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </button>

          {project.description?.isEdited && (
            <span className="rounded-full bg-[#A3E635]/15 px-2 py-0.5 text-[10px] font-medium text-[#A3E635]">
              Edited
            </span>
          )}

          {project.isMissing && (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
              Missing on GitHub
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdate({
              ...project,
              visible: !project.visible,
            })
          }
          aria-label={
            project.visible ? 'Hide project from portfolio' : 'Show project in portfolio'
          }
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
            project.visible
              ? 'border-[#A3E635]/30 bg-[#A3E635]/10 text-[#A3E635]'
              : 'border-[#232936] bg-[#0B0D12] text-[#94A3B8]'
          }`}
        >
          {project.visible ? (
            <>
              <Eye className="h-3.5 w-3.5" />
              <span>Visible</span>
            </>
          ) : (
            <>
              <EyeOff className="h-3.5 w-3.5" />
              <span>Hidden</span>
            </>
          )}
        </button>
      </div>

      <div className="space-y-2.5">
        <input
          type="text"
          aria-label="Project title"
          value={project.title}
          onChange={(e) =>
            onUpdate({
              ...project,
              title: e.target.value,
              description: {
                value: project.description?.value || '',
                isEdited: true,
              },
            })
          }
          placeholder="Project title"
          className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-1.5 text-sm font-medium text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635]"
        />

        <textarea
          rows={2}
          aria-label="Project description"
          value={project.description?.value || ''}
          onChange={(e) =>
            onUpdate({
              ...project,
              description: {
                value: e.target.value,
                isEdited: true,
              },
            })
          }
          placeholder="Describe what this project does and your technical impact..."
          className="w-full rounded-lg border border-[#232936] bg-[#0B0D12] px-3 py-2 text-xs text-[#F8FAFC] placeholder-[#64748B] outline-none focus:border-[#A3E635] resize-y"
        />
      </div>

      {project.tags && project.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {project.tags.slice(0, 6).map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-[#232936] bg-[#0B0D12] px-2 py-0.5 text-[11px] text-[#94A3B8]"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProjectsTab({ portfolio, onChange }: ProjectsTabProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const projects = portfolio.projects || [];
  const itemIds = projects.map((p, idx) => String(p.repoId ?? `idx-${idx}`));

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = itemIds.indexOf(String(active.id));
    const newIndex = itemIds.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;

    onChange((prev) => {
      const reordered = arrayMove(prev.projects || [], oldIndex, newIndex).map(
        (proj, index) => ({
          ...proj,
          order: index,
        })
      );
      return {
        ...prev,
        projects: reordered,
      };
    });
  }

  function handleProjectUpdate(targetIndex: number, updated: PortfolioProject) {
    onChange((prev) => ({
      ...prev,
      projects: (prev.projects || []).map((proj, idx) =>
        idx === targetIndex ? updated : proj
      ),
    }));
  }

  function handleAddCustomProject(project: PortfolioProject) {
    onChange((prev) => ({
      ...prev,
      projects: [project, ...(prev.projects || [])].map((proj, idx) => ({
        ...proj,
        order: idx,
      })),
    }));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
            Featured Projects ({projects.filter((p) => p.visible).length}/
            {projects.length} visible)
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Drag to reorder. Manual edits are preserved during GitHub sync.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#A3E635] px-3 py-1.5 text-xs font-semibold text-[#0B0D12] hover:bg-[#bef264] transition shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Custom Project</span>
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#232936] bg-[#151922]/50 p-8 text-center space-y-2">
          <p className="text-sm text-[#94A3B8]">No projects in this portfolio yet.</p>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="text-xs font-medium text-[#A3E635] hover:underline"
          >
            Add your first custom project
          </button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {projects.map((project, index) => {
                const sortableId = String(project.repoId ?? `idx-${index}`);
                return (
                  <SortableProjectCard
                    key={sortableId}
                    sortableId={sortableId}
                    project={project}
                    onUpdate={(updated) => handleProjectUpdate(index, updated)}
                  />
                );
              })}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <AddProjectModal
        isOpen={isModalOpen}
        nextOrder={projects.length}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddCustomProject}
      />
    </div>
  );
}
