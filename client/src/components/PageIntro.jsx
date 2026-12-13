// Title band used at the top of inner pages.
export default function PageIntro({ eyebrow, title, description, children }) {
  return (
    <section className="border-b border-line bg-surface">
      <div className="container-page py-10 md:py-14">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-2 text-3xl font-semibold md:text-4xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-muted">{description}</p>}
        {children}
      </div>
    </section>
  )
}
