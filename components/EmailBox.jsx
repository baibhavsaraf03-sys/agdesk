/** Sign-up for the weekly email. Mock-up: the button is not connected until an email service is chosen. */
export default function EmailBox({ line }) {
  return (
    <form className={line ? "em em-line" : "em"} aria-label="Weekly email">
      <div>
        <h2>Who Owes Whom</h2>
        <p>One email a week on the countries in debt, the lenders they owe and the court cases in between. Written by Baibhav, free.</p>
      </div>
      <div className="em-row">
        <label className="em-l" htmlFor={line ? "em-a" : "em-b"}>Your email address</label>
        <input id={line ? "em-a" : "em-b"} type="email" placeholder="Your email address" autoComplete="email" />
        <button className="btn pri" type="button">Sign up</button>
      </div>
    </form>
  );
}
