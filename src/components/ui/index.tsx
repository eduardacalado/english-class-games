import type { ComponentProps } from 'react';
import { cva } from 'class-variance-authority';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as Dialog from '@radix-ui/react-alert-dialog';

const cn = (...classes: ClassValue[]) => twMerge(clsx(classes));

const buttonVariants = cva('ui-button', {
  variants: { variant: {
    primary: 'bg-primary text-primary-foreground',
    secondary: 'bg-secondary text-secondary-foreground',
    destructive: 'ui-destructive',
  } },
  defaultVariants: { variant: 'primary' },
});

export function Button({ variant, className, ...props }: ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'destructive';
}) {
  return <button className={cn(buttonVariants({ variant }), className)} {...props} />;
}

export function ButtonLink({ className, ...props }: ComponentProps<'a'>) {
  return <a className={cn(buttonVariants({ variant: 'secondary' }), 'no-underline', className)} {...props} />;
}

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={twMerge('ui-input', className)} {...props} />;
}

export function Label(props: ComponentProps<'label'>) {
  return <label {...props} />;
}

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return <section className={twMerge('ui-card', className)} {...props} />;
}

export function Alert({ className, ...props }: ComponentProps<'p'>) {
  return <p role="alert" className={twMerge('ui-alert', className)} {...props} />;
}

export function Badge({ className, ...props }: ComponentProps<'span'>) {
  return <span className={twMerge('ui-badge', className)} {...props} />;
}

export const AlertDialog = Dialog.Root;
export const AlertDialogTrigger = Dialog.Trigger;
export const AlertDialogCancel = Dialog.Cancel;
export const AlertDialogTitle = Dialog.Title;
export const AlertDialogDescription = Dialog.Description;

export function AlertDialogContent({ children, ...props }: ComponentProps<typeof Dialog.Content>) {
  return <Dialog.Portal>
    <Dialog.Overlay className="ui-dialog-overlay" />
    <Dialog.Content className="ui-card ui-dialog" {...props}>{children}</Dialog.Content>
  </Dialog.Portal>;
}
