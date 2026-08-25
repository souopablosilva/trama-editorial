import { Redirect } from "wouter";

/** A curadoria de trilhas é operada exclusivamente no workspace da publicação. */
export default function LearningPathsAdmin() {
  return <Redirect to="/admin" />;
}
