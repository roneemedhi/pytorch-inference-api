// Optional scene metadata for Replit workspace integrations. When the
// workspace's scene controls are enabled for this project, a viewer's click on
// a scene segment scopes their next chat request to that scene's source file.
// Fill one entry per SCENE_DURATIONS key in VideoTemplate.tsx only when a
// skill reference asks for it; otherwise leave the map empty. Scenes missing
// from the map still play and can be jumped to.
//
// Example:
//   export const SCENE_DETAILS: Record<string, SceneDetails> = {
//     open: { title: 'Intro', filePath: 'src/components/video/video_scenes/Scene1.tsx' },
//   };

export interface SceneDetails {
  title: string;
  filePath: string;
}

export const SCENE_DETAILS: Record<string, SceneDetails> = {
  input: { title: 'One image', filePath: 'src/components/video/Scene01.tsx' },
  request: { title: 'Request control', filePath: 'src/components/video/Scene02.tsx' },
  batch: { title: 'Bounded batching', filePath: 'src/components/video/Scene03.tsx' },
  prediction: { title: 'Ranked output', filePath: 'src/components/video/Scene04.tsx' },
  resolve: { title: 'Inference Lab', filePath: 'src/components/video/Scene05.tsx' },
};
