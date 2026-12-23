'use client';

import React from 'react';
import { Pencil, Image as ImageIcon } from 'lucide-react';
import { useVisualEdit } from './VisualEditProvider';

interface EditableTextProps {
  contentKey: string;
  defaultValue: string;
  label: string;
  kind?: 'text' | 'textarea' | 'heading';
  pagePath?: string;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div';
  className?: string;
}

export function EditableText({
  contentKey,
  defaultValue,
  label,
  kind = 'text',
  pagePath,
  as: Tag = 'span',
  className,
}: EditableTextProps) {
  const { isAdmin, isEditMode, getValue, openEditor } = useVisualEdit();
  const value = getValue(contentKey, defaultValue);

  if (!isAdmin || !isEditMode) {
    return <Tag className={className}>{value}</Tag>;
  }

  return (
    <Tag
      onClick={(e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        openEditor({ key: contentKey, label, kind, defaultValue, pagePath });
      }}
      title={`Editar en vivo: ${label}`}
      data-live-editable="1"
      className={`${className || ''} cursor-pointer rounded outline-2 outline-dashed outline-amber-400/80 outline-offset-2 transition hover:bg-amber-400/15`}
    >
      {value}
      <Pencil className="ml-1.5 inline-block h-3.5 w-3.5 text-amber-400 align-baseline" />
    </Tag>
  );
}

interface EditableImageProps {
  contentKey: string;
  defaultSrc: string;
  alt: string;
  label: string;
  pagePath?: string;
  className?: string;
  wrapperClassName?: string;
}

export function EditableImage({
  contentKey,
  defaultSrc,
  alt,
  label,
  pagePath,
  className,
  wrapperClassName,
}: EditableImageProps) {
  const { isAdmin, isEditMode, getValue, openEditor } = useVisualEdit();
  const src = getValue(contentKey, defaultSrc);

  if (!isAdmin || !isEditMode) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={className} />;
  }

  return (
    <div
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        openEditor({ key: contentKey, label, kind: 'image', defaultValue: defaultSrc, pagePath });
      }}
      title={`Cambiar imagen en vivo: ${label}`}
      data-live-editable="1"
      className={`group relative cursor-pointer ${wrapperClassName || 'h-full w-full'}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className={className} />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 outline-2 outline-dashed outline-amber-400 transition group-hover:opacity-100">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B2B24] px-3 py-1.5 text-xs font-bold text-white shadow-lg">
          <ImageIcon className="h-3.5 w-3.5 text-amber-400" /> Cambiar imagen
        </span>
      </div>
    </div>
  );
}
