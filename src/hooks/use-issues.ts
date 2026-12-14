import { useCallback } from 'react';
import usePortal from './use-portal';
import type { Issue, IssueComment, IssuesSummary, IssuePriority, IssueCategory } from '../types/portal';

const useIssues = () => {
  const { get, post, patch, del } = usePortal();

  const listIssues = useCallback((): Promise<Issue[]> => get('issues').then((data: any) => data?.issues ?? []), [get]);

  const getIssue = useCallback((id: string): Promise<Issue> => get(`issues/${id}`).then((data: any) => data?.issue ?? data), [get]);

  const getComments = useCallback((id: string): Promise<IssueComment[]> => get(`issues/${id}/comments`).then((data: any) => data?.comments ?? []), [get]);

  const getSummary = useCallback((): Promise<IssuesSummary> => get('issues/summary'), [get]);

  const createIssue = useCallback(
    (data: { title: string; report: string; priority?: IssuePriority; category?: IssueCategory; order?: string; tags?: string[] }): Promise<Issue> =>
      post('issues', data).then((res: any) => res?.issue ?? res),
    [post]
  );

  const addComment = useCallback(
    (issueId: string, content: string) => post(`issues/${issueId}/comments`, { content }).then((res: any) => res?.comment ?? res),
    [post]
  );

  const addReply = useCallback(
    (issueId: string, commentId: string, content: string) =>
      post(`issues/${issueId}/comments/${commentId}/replies`, { content }).then((res: any) => res?.comment ?? res),
    [post]
  );

  const editComment = useCallback(
    (issueId: string, commentId: string, content: string) =>
      patch(`issues/${issueId}/comments/${commentId}`, { content }).then((res: any) => res?.comment ?? res),
    [patch]
  );

  const deleteComment = useCallback((issueId: string, commentId: string) => del(`issues/${issueId}/comments/${commentId}`), [del]);

  return { listIssues, getIssue, getComments, getSummary, createIssue, addComment, addReply, editComment, deleteComment };
};

export default useIssues;
