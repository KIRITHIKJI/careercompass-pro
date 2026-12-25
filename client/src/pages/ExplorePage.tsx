import { Link } from "react-router-dom";
import { primary } from "../ui";

export function ExplorePage() {
  return (
    <>
      <h1>Explore is coming soon</h1>
      <p className="mt-4 max-w-prose">This page will have one search box for roles, skills and free learning resources, and a feed of updates such as events and workshops.</p>
      <p className="mt-4 max-w-prose text-soft">There is nothing to search yet. Your path is ready to use now.</p>
      <Link className={`${primary} mt-8`} to="/path">Go to My Path</Link>
    </>
  );
}
