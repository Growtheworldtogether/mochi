'use client';
/** A small form whose button asks before it does something that cannot be undone. */
export default function Confirm({ action, message, fields = {}, className = 'btn btn-sm btn-danger', children }) {
  return (
    <form action={action} onSubmit={(e) => { if (!window.confirm(message)) e.preventDefault(); }} style={{ margin: 0 }}>
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <button className={className} type="submit">{children}</button>
    </form>
  );
}
