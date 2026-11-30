import Icon from './ui/Icon';

const contactClass = 'inline-flex min-h-11 items-center gap-2 text-sky transition-colors hover:text-white';

export default function CreatorFooter() {
  return (
    <footer className="border-t border-line bg-sunken pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-sm">
      <div className="mx-auto flex max-w-5xl flex-col items-center px-5 gap-x-8 sm:flex-row sm:justify-between">
        <p>
          <span className="text-mist">ผู้สร้าง</span> <span className="font-semibold">Warakorn Junsongnean</span>
        </p>
        <div className="flex flex-col items-center gap-x-6 sm:flex-row">
          <a className={contactClass} href="mailto:junsongneanart@gmail.com">
            <Icon name="mail" className="size-4" />
            <span className="sr-only">Gmail</span> junsongneanart@gmail.com
          </a>
          <a className={contactClass} href="https://x.com/DevYuki5263" target="_blank" rel="noopener noreferrer">
            <Icon name="x" className="size-4" />
            <span className="sr-only">X</span> @DevYuki5263
          </a>
        </div>
      </div>
    </footer>
  );
}
